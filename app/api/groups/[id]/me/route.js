import { createHash } from 'node:crypto';
import { rpc } from '../../../../../lib/db.js';

// Devolve os dados cifrados de uma pessoa só para quem sabe a senha dela.
// shortcut: sem limite de tentativas (cada uma custa um PBKDF2 a quem tenta), limitar se o app for aberto a estranhos
export async function POST(req, { params }) {
  const { id } = await params;
  const { email, authKey } = await req.json().catch(() => ({}));
  if (typeof email !== 'string' || typeof authKey !== 'string') return Response.json({ error: 'Dados inválidos' }, { status: 400 });
  const participant = await rpc('find_participant', {
    p_group_id: id,
    p_email: email.trim().toLowerCase(),
    p_auth_hash: createHash('sha256').update(authKey).digest('hex'),
  });
  if (!participant) return Response.json({ error: 'E-mail ou senha incorretos' }, { status: 404 });
  return Response.json(participant);
}
