import './globals.css';

export const metadata = { title: 'Amigo Secreto' };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body><main>{children}</main></body>
    </html>
  );
}
