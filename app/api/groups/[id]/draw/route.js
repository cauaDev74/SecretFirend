import { db } from '../../../../../lib/db.js';
import { draw } from '../../../../../lib/draw.js';
import { sealFor } from '../../../../../lib/keys.js';
import { sendResultMail } from '../../../../../lib/mail.js';

export async function POST(req, { params }) {
  const { id } = await params;
  const { adminToken } = await req.json().catch(() => ({}));
  const g = db.prepare('SELECT * FROM groups WHERE id = ?').get(id);
  if (!g || !adminToken || g.admin_token !== adminToken) return Response.json({ error: 'Não autorizado' }, { status: 403 });
  if (g.drawn) return Response.json({ error: 'O sorteio já aconteceu' }, { status: 409 });

  const ps = db.prepare('SELECT id, name, email, public_key, fingerprint FROM participants WHERE group_id = ?').all(id);
  if (ps.length < 3) return Response.json({ error: 'São necessários pelo menos 3 participantes' }, { status: 400 });

  const byId = new Map(ps.map((p) => [p.id, p]));
  // Os pares só existem dentro deste map; depois disso sobra apenas o texto cifrado.
  const sealed = await Promise.all(draw(ps.map((p) => p.id)).map(async ([giver, receiver]) =>
    [giver, await sealFor(byId.get(giver).public_key, byId.get(receiver).name)]));

  db.exec('BEGIN');
  try {
    const count = db.prepare('SELECT COUNT(*) AS n FROM participants WHERE group_id = ?').get(id).n;
    if (count !== ps.length) throw new Error('Alguém entrou durante o sorteio, tente de novo');
    if (db.prepare('UPDATE groups SET drawn = 1 WHERE id = ? AND drawn = 0').run(id).changes !== 1) throw new Error('O sorteio já aconteceu');
    const up = db.prepare('UPDATE participants SET result = ? WHERE id = ?');
    for (const [pid, result] of sealed) up.run(result, pid);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    return Response.json({ error: e.message }, { status: 409 });
  }

  const base = process.env.APP_URL || new URL(req.url).origin;
  const sent = await Promise.allSettled(ps.map((p) => sendResultMail({
    to: p.email, name: p.name, groupName: g.name, link: `${base}/r/${p.id}`, fingerprint: p.fingerprint,
  })));
  const failed = ps.filter((_, i) => sent[i].status === 'rejected').map((p) => p.name);
  sent.forEach((s) => s.status === 'rejected' && console.error(s.reason));
  return Response.json({ ok: true, failed });
}
