import nodemailer from 'nodemailer';

let transport;

// O e-mail leva só o link e a impressão digital; o nome sorteado nunca passa por aqui.
export async function sendResultMail({ to, name, groupName, link, fingerprint }) {
  const text = `Olá, ${name}!\n\nO sorteio do amigo secreto "${groupName}" aconteceu.\n` +
    `Abra o link e digite a sua senha para ver quem você tirou:\n${link}\n\n` +
    `Sua impressão digital de chave: ${fingerprint} (deve ser a mesma que apareceu no seu cadastro).`;
  const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    // Publicado, isso é falha: o organizador precisa saber que ninguém recebeu.
    if (process.env.VERCEL) throw new Error('Defina GMAIL_USER e GMAIL_APP_PASSWORD');
    console.log(`[e-mail simulado] para ${to}: ${link}`);
    return;
  }
  transport ??= nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } });
  await transport.sendMail({
    from: { name: 'Amigo Secreto', address: GMAIL_USER },
    to,
    subject: `Amigo secreto: ${groupName}`.replace(/[\r\n]+/g, ' '),
    text,
  });
}
