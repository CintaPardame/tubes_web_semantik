import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Indo Viral Old (1990 - 2010)',
  description: 'Kumpulan lagu-lagu hits Indonesia era 1990 sampai 2010.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-slate-900 text-slate-100 font-sans selection:bg-slate-700 selection:text-white">
        {children}
      </body>
    </html>
  );
}
