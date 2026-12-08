import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kurdish AI Companion • Admin',
  description: 'Administration dashboard for characters, KPIs, and safety reports',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
