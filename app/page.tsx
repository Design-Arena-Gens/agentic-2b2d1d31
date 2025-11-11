'use client';

import { FormEvent, useMemo, useState } from 'react';

type BotDecision =
  | {
      action: string;
      reason: string;
      size?: number;
    }
  | undefined;

type BotResponse = {
  status: string;
  decision?: BotDecision;
  ticker?: {
    instId: string;
    last: string;
    bidPx: string;
    askPx: string;
    vol24h: string;
  };
  currentPos?: number;
  balance?: Array<{
    ccy: string;
    availBal: string;
  }>;
  order?: {
    ordId: string;
    sMsg: string;
  };
  error?: string;
};

const defaultConfig = {
  instrument: 'BTC-USDT-SWAP',
  leverage: 5,
  baseOrderSize: 1,
  maxPositionSize: 3,
  takeProfit: 0.004,
  stopLoss: 0.003,
  signalLookback: 60
};

export default function Page() {
  const [config, setConfig] = useState(defaultConfig);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<BotResponse | null>(null);
  const [mode, setMode] = useState<'analyze' | 'execute'>('analyze');

  const leverageWarning = useMemo(() => {
    if (config.leverage > 15) return 'Extreme leverage';
    if (config.leverage > 10) return 'High leverage';
    if (config.leverage > 5) return 'Moderate leverage';
    return 'Conservative leverage';
  }, [config.leverage]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/bot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ...config, action: mode })
      });

      const data = (await res.json()) as BotResponse;
      if (!res.ok) {
        setResponse({ error: data.error ?? 'Unknown error', status: 'error' });
        return;
      }
      setResponse(data);
    } catch (err) {
      setResponse({
        status: 'error',
        error: err instanceof Error ? err.message : 'Unknown error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof typeof config, value: string) => {
    setConfig((prev) => ({
      ...prev,
      [field]: Number.isNaN(Number(value)) ? value : Number(value)
    }));
  };

  return (
    <main className="page">
      <header className="hero">
        <h1>OKX Scrap Futures Bot</h1>
        <p>
          Autonomous momentum-based scalping bot for perpetual futures on OKX. Configure risk
          parameters, analyze signals, and execute trades directly.
        </p>
      </header>

      <section className="panel">
        <form onSubmit={handleSubmit} className="config-grid">
          <div className="field">
            <label htmlFor="instrument">Instrument</label>
            <input
              id="instrument"
              value={config.instrument}
              onChange={(e) => handleChange('instrument', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="leverage">Leverage</label>
            <input
              id="leverage"
              type="number"
              min={1}
              max={50}
              value={config.leverage}
              onChange={(e) => handleChange('leverage', e.target.value)}
            />
            <span className="hint">{leverageWarning}</span>
          </div>

          <div className="field">
            <label htmlFor="baseOrderSize">Base Order Size</label>
            <input
              id="baseOrderSize"
              type="number"
              min={0.1}
              step={0.1}
              value={config.baseOrderSize}
              onChange={(e) => handleChange('baseOrderSize', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="maxPositionSize">Max Position Size</label>
            <input
              id="maxPositionSize"
              type="number"
              min={config.baseOrderSize}
              step={0.1}
              value={config.maxPositionSize}
              onChange={(e) => handleChange('maxPositionSize', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="takeProfit">Take Profit (fraction)</label>
            <input
              id="takeProfit"
              type="number"
              min={0.001}
              step={0.001}
              value={config.takeProfit}
              onChange={(e) => handleChange('takeProfit', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="stopLoss">Stop Loss (fraction)</label>
            <input
              id="stopLoss"
              type="number"
              min={0.001}
              step={0.001}
              value={config.stopLoss}
              onChange={(e) => handleChange('stopLoss', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="signalLookback">Signal Lookback</label>
            <input
              id="signalLookback"
              type="number"
              min={10}
              max={300}
              value={config.signalLookback}
              onChange={(e) => handleChange('signalLookback', e.target.value)}
            />
          </div>

          <div className="actions">
            <div className="mode-toggle">
              <button
                type="button"
                className={mode === 'analyze' ? 'active' : ''}
                onClick={() => setMode('analyze')}
              >
                Analyze Signal
              </button>
              <button
                type="button"
                className={mode === 'execute' ? 'active' : ''}
                onClick={() => setMode('execute')}
              >
                Execute Trade
              </button>
            </div>
            <button type="submit" className="primary" disabled={loading}>
              {loading ? 'Processing…' : mode === 'execute' ? 'Execute Bot Cycle' : 'Run Analysis'}
            </button>
          </div>
        </form>
      </section>

      {response && (
        <section className="panel">
          <h2>Bot Output</h2>
          {response.error ? (
            <div className="error">{response.error}</div>
          ) : (
            <div className="grid">
              <div>
                <strong>Status:</strong> {response.status}
              </div>
              {response.decision && (
                <>
                  <div>
                    <strong>Decision:</strong> {response.decision.action}
                  </div>
                  <div>
                    <strong>Reason:</strong> {response.decision.reason}
                  </div>
                  {response.decision.size && (
                    <div>
                      <strong>Size:</strong> {response.decision.size}
                    </div>
                  )}
                </>
              )}
              {response.ticker && (
                <>
                  <div>
                    <strong>Last Price:</strong> {response.ticker.last}
                  </div>
                  <div>
                    <strong>Bid / Ask:</strong> {response.ticker.bidPx} / {response.ticker.askPx}
                  </div>
                  <div>
                    <strong>24h Volume:</strong> {response.ticker.vol24h}
                  </div>
                </>
              )}
              <div>
                <strong>Position:</strong> {response.currentPos ?? 0}
              </div>
              {response.balance && (
                <div className="balance">
                  <strong>Balances:</strong>
                  <ul>
                    {response.balance.map((item) => (
                      <li key={item.ccy}>
                        {item.ccy}: {item.availBal}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {response.order && (
                <div>
                  <strong>Order ID:</strong> {response.order.ordId}{' '}
                  {response.order.sMsg ? `(${response.order.sMsg})` : ''}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <footer className="footer">
        <p>
          Ensure API key has futures trading permissions. Strategy executes single-cycle scrap
          trades; schedule via external cron for continuous automation.
        </p>
      </footer>
    </main>
  );
}
