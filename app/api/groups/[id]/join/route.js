import { randomUUID } from 'node:crypto';
import { rpc } from '../../../../../lib/db.js';
import { fingerprint, importPublicKey } from '../../../../../lib/keys.js';

const B64 = /^[A-Za-z0-9+/]+=*$/;

export async function POST(req, { params }) {
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name ?? '').trim();
  // 40 caracteres cabem no limite de 190 bytes do RSA-OAEP-2048 mesmo com emojis.
  if (!name || [...name].length > 40) return Response.json({ error: 'Nome deve ter de 1 a 40 caracteres' }, { status: 400 });
  for (const f of ['publicKey', 'encPrivateKey', 'salt', 'iv']) {
    if (typeof b[f] !== 'string' || !B64.test(b[f]) || b[f].length > 4000) return Response.json({ error: 'Chave inválida' }, { status: 400 });
  }
  // Uma chave menor que 2048 bits não comporta nomes longos e travaria o sorteio do grupo inteiro.
  let key = null;
  try { key = await importPublicKey(b.publicKey); } catch { /* base64 ou chave malformada */ }
  if (key?.algorithm.modulusLength !== 2048) return Response.json({ error: 'Chave pública inválida' }, { status: 400 });

  const pid = randomUUID();
  const fp = await fingerprint(b.publicKey);
  const status = await rpc('join_group', {
    p_group_id: id, p_id: pid, p_name: name, p_email: null, p_public_key: b.publicKey,
    p_fingerprint: fp, p_enc_private_key: b.encPrivateKey, p_salt: b.salt, p_iv: b.iv,
  });
  if (status === 'not_found') return Response.json({ error: 'Grupo não encontrado' }, { status: 404 });
  if (status === 'drawn') return Response.json({ error: 'O sorteio já aconteceu' }, { status: 409 });
  if (status === 'duplicate') return Response.json({ error: 'Já tem alguém com esse nome. Use um sobrenome ou apelido.' }, { status: 409 });
  return Response.json({ participantId: pid, fingerprint: fp });
}
