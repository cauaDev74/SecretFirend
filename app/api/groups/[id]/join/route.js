import { randomUUID } from 'node:crypto';
import { db } from '../../../../../lib/db.js';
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
  for (const f of ['publicKey', 'encPrivateKey', 'salt', 'iv']) {
    if (typeof b[f] !== 'string' || !B64.test(b[f]) || b[f].length > 4000) return Response.json({ error: 'Chave inválida' }, { status: 400 });
  }
  try { await importPublicKey(b.publicKey); } catch { return Response.json({ error: 'Chave pública inválida' }, { status: 400 }); }

  const g = db.prepare('SELECT drawn FROM groups WHERE id = ?').get(id);
  if (!g) return Response.json({ error: 'Grupo não encontrado' }, { status: 404 });
  if (g.drawn) return Response.json({ error: 'O sorteio já aconteceu' }, { status: 409 });

  const pid = randomUUID();
  const fp = await fingerprint(b.publicKey);
  try {
    db.prepare(`INSERT INTO participants (id, group_id, name, email, public_key, fingerprint, enc_private_key, salt, iv)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(pid, id, name, email, b.publicKey, fp, b.encPrivateKey, b.salt, b.iv);
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return Response.json({ error: 'Esse e-mail já está no grupo' }, { status: 409 });
    throw e;
  }
  return Response.json({ participantId: pid, fingerprint: fp });
}
