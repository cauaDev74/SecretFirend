import { randomUUID, randomBytes } from 'node:crypto';
import { rpc } from '../../../lib/db.js';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? '').trim();
  if (!name || name.length > 80) return Response.json({ error: 'Nome do grupo inválido' }, { status: 400 });
  const id = randomUUID();
  const adminToken = randomBytes(24).toString('base64url');
  await rpc('create_group', { p_id: id, p_name: name, p_admin_token: adminToken });
  return Response.json({ id, adminToken });
}
