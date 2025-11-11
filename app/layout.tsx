import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'OKX Futures Scrap Bot',
  description: 'Autonomous scrap trading bot controller for OKX perpetual futures.'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
