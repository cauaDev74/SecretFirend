import { createHash, randomUUID } from 'node:crypto';
import { rpc } from '../../../../../lib/db.js';
import { fingerprint, importPublicKey } from '../../../../../lib/keys.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const B64 = /^[A-Za-z0-9+/]+=*$/;

export async function POST(req, { params }) {
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name ?? '').trim();
  const email = String(b.email ?? '').trim().toLowerCase();
  // 40 caracteres cabem no limite de 190 bytes do RSA-OAEP-2048 mesmo com emojis.
  if (!name || [...name].length > 40) return Response.json({ error: 'Nome deve ter de 1 a 40 caracteres' }, { status: 400 });
  if (!EMAIL.test(email) || email.length > 200) return Response.json({ error: 'E-mail inválido' }, { status: 400 });
  for (const f of ['publicKey', 'encPrivateKey', 'salt', 'iv', 'authKey']) {
    if (typeof b[f] !== 'string' || !B64.test(b[f]) || b[f].length > 4000) return Response.json({ error: 'Chave inválida' }, { status: 400 });
  }
  try { await importPublicKey(b.publicKey); } catch { return Response.json({ error: 'Chave pública inválida' }, { status: 400 }); }

  const pid = randomUUID();
  const fp = await fingerprint(b.publicKey);
  const status = await rpc('join_group', {
    p_group_id: id, p_id: pid, p_name: name, p_email: email, p_public_key: b.publicKey,
    p_fingerprint: fp, p_enc_private_key: b.encPrivateKey, p_salt: b.salt, p_iv: b.iv,
    p_auth_hash: createHash('sha256').update(b.authKey).digest('hex'),
  });
  if (status === 'not_found') return Response.json({ error: 'Grupo não encontrado' }, { status: 404 });
  if (status === 'drawn') return Response.json({ error: 'O sorteio já aconteceu' }, { status: 409 });
  if (status === 'duplicate') return Response.json({ error: 'Esse e-mail já está no grupo' }, { status: 409 });
  return Response.json({ participantId: pid, fingerprint: fp });
}
