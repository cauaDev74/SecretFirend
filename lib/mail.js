// O e-mail leva só o link e a impressão digital; o nome sorteado nunca passa por aqui.
export async function sendResultMail({ to, name, groupName, link, fingerprint }) {
  const text = `Olá, ${name}!\n\nO sorteio do amigo secreto "${groupName}" aconteceu.\n` +
    `Abra o link e digite a sua senha para ver quem você tirou:\n${link}\n\n` +
    `Sua impressão digital de chave: ${fingerprint} (deve ser a mesma que apareceu no seu cadastro).`;
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
    // Publicado, isso é falha: o organizador precisa saber que ninguém recebeu.
    if (process.env.VERCEL) throw new Error('Defina RESEND_API_KEY e MAIL_FROM');
    console.log(`[e-mail simulado] para ${to}: ${link}`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject: `Amigo secreto: ${groupName}`, text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}
