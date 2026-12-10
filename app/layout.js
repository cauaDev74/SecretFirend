import { Bricolage_Grotesque, Figtree } from 'next/font/google';
import Link from 'next/link';
import './globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--display' });
const body = Figtree({ subsets: ['latin'], variable: '--body' });

export const metadata = { title: 'Amigo Secreto', description: 'Sorteio de amigo secreto em que ninguém vê o resultado dos outros.' };
export const viewport = { themeColor: '#0f4a3b' };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body>
        <header><Link href="/">Amigo Secreto</Link></header>
        <main>{children}</main>
      </body>
    </html>
  );
}
