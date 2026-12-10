import { db } from '../../../../lib/db.js';

// Devolve só material cifrado: sem a senha do participante, nada disso revela o resultado.
export async function GET(_req, { params }) {
  const { pid } = await params;
  const p = db.prepare(`SELECT p.name, p.fingerprint, p.enc_private_key, p.salt, p.iv, p.result, g.name AS group_name
    FROM participants p JOIN groups g ON g.id = p.group_id WHERE p.id = ?`).get(pid);
  if (!p) return Response.json({ error: 'Participante não encontrado' }, { status: 404 });
  return Response.json({
    name: p.name, groupName: p.group_name, fingerprint: p.fingerprint,
    encPrivateKey: p.enc_private_key, salt: p.salt, iv: p.iv, result: p.result,
  });
}
