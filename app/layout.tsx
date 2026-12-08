import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Indo Viral Old (1990–2010) — Semantic Music Archive',
  description:
    'Arsip dan mesin pencari musik legendaris Indonesia era 1990–2010 berbasis Web Semantik (RDF, SPARQL 1.1, & Apache Jena Fuseki).',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans selection:bg-amber-400/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
