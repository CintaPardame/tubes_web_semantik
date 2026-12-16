import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Indo Viral Old (1990–2010)',
  description: 'Katalog pencarian lagu legendaris Indonesia era 1990 sampai 2010.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#faf7f2] text-[#1c1917] font-sans selection:bg-[#a63c1a]/15 selection:text-[#1c1917]">
        {children}
      </body>
    </html>
  );
}
