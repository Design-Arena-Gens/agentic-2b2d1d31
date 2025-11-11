import { NextResponse } from 'next/server';
import {
  fetchBalance,
  fetchCandles,
  fetchPositions,
  fetchTicker,
  getCredentialsFromEnv,
  placeOrder
} from '@/lib/okx';
import { decideScrapTrade, ScrapBotConfig } from '@/lib/strategy';

type BotRequest = Partial<ScrapBotConfig> & {
  action: 'analyze' | 'execute';
};

const defaultConfig: ScrapBotConfig = {
  instrument: 'BTC-USDT-SWAP',
  leverage: 5,
  baseOrderSize: 1,
  maxPositionSize: 3,
  takeProfit: 0.004,
  stopLoss: 0.003,
  signalLookback: 60
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as BotRequest;
    const config: ScrapBotConfig = { ...defaultConfig, ...body };
    const credentials = getCredentialsFromEnv();

    const [ticker, positions, candles, balance] = await Promise.all([
      fetchTicker(config.instrument, credentials),
      fetchPositions(config.instrument, credentials),
      fetchCandles({
        instId: config.instrument,
        bar: '1m',
        limit: Math.max(config.signalLookback, 120),
        credentials
      }),
      fetchBalance(credentials)
    ]);

    const position = positions.find((p) => p.instId === config.instrument);
    const currentPos = position ? Number(position.pos) : 0;

    const decision = decideScrapTrade({
      ticker,
      candles,
      config,
      currentPos
    });

    if (body.action === 'execute' && decision.action !== 'hold') {
      if ('size' in decision) {
        const side = decision.action === 'long-entry' ? 'buy' : 'sell';
        const order = await placeOrder(
          {
            instId: config.instrument,
            tdMode: 'cross',
            side,
            ordType: 'market',
            sz: decision.size.toString()
          },
          credentials
        );

        return NextResponse.json({
          status: 'order-submitted',
          decision,
          order
        });
      }

      const reduceSide =
        decision.action === 'reduce-long'
          ? 'sell'
          : decision.action === 'reduce-short'
            ? 'buy'
            : undefined;
      if (reduceSide && Math.abs(currentPos) > 0) {
        const order = await placeOrder(
          {
            instId: config.instrument,
            tdMode: 'cross',
            side: reduceSide,
            ordType: 'market',
            sz: Math.min(Math.abs(currentPos), config.baseOrderSize).toString(),
            reduceOnly: 'true'
          },
          credentials
        );
        return NextResponse.json({
          status: 'reduce-submitted',
          decision,
          order
        });
      }
    }

    return NextResponse.json({
      status: 'analysis',
      decision,
      ticker,
      currentPos,
      balance
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      {
        error: message
      },
      { status: 500 }
    );
  }
}
