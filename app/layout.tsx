import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'IndoViral Music Search - Semantic Web Engine (1990–2010)',
  description:
    'Mesin pencari lagu Indonesia yang viral pada periode 1990–2010 dan tetap hits hingga kini, berbasis Semantic Web, RDF, dan SPARQL.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100 font-sans selection:bg-purple-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
