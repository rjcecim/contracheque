import type { Metadata } from 'next';
import { Public_Sans } from 'next/font/google';

import { cn } from '@/lib/utils';

import './globals.css';

const publicSans = Public_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Simulador de Contracheque — TCE/PA',
  description:
    'Simulação de remuneração dos servidores do Tribunal de Contas do Estado do Pará. Os cálculos acontecem no navegador. Tabela de vencimentos com vigência em maio de 2026.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={cn(publicSans.variable)}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
