import { rpc } from '../../../../../lib/db.js';
import { draw } from '../../../../../lib/draw.js';
import { sealFor } from '../../../../../lib/keys.js';
import { sendResultMail } from '../../../../../lib/mail.js';

const ERRORS = {
  forbidden: ['Não autorizado', 403],
  drawn: ['O sorteio já aconteceu', 409],
  changed: ['Alguém entrou durante o sorteio, tente de novo', 409],
};
const fail = (status) => Response.json({ error: ERRORS[status][0] }, { status: ERRORS[status][1] });

export async function POST(req, { params }) {
  const { id } = await params;
  const { adminToken } = await req.json().catch(() => ({}));
  if (typeof adminToken !== 'string' || !adminToken) return fail('forbidden');

  const auth = { p_group_id: id, p_admin_token: adminToken };
  const data = await rpc('get_draw_data', auth);
  if (data.status !== 'ok') return fail(data.status);
  const ps = data.participants;
  if (ps.length < 3) return Response.json({ error: 'São necessários pelo menos 3 participantes' }, { status: 400 });

  const byId = new Map(ps.map((p) => [p.id, p]));
  // Os pares só existem dentro deste map; depois disso sobra apenas o texto cifrado.
  const sealed = await Promise.all(draw(ps.map((p) => p.id)).map(async ([giver, receiver]) =>
    [giver, await sealFor(byId.get(giver).publicKey, byId.get(receiver).name)]));

  const status = await rpc('apply_draw', { ...auth, p_results: Object.fromEntries(sealed) });
  if (status !== 'ok') return fail(status);

  const base = process.env.APP_URL || new URL(req.url).origin;
  const sent = await Promise.allSettled(ps.map((p) => sendResultMail({
    to: p.email, name: p.name, groupName: data.groupName, link: `${base}/r/${p.id}`, fingerprint: p.fingerprint,
  })));
  const failed = ps.filter((_, i) => sent[i].status === 'rejected').map((p) => p.name);
  sent.forEach((s) => s.status === 'rejected' && console.error(s.reason));
  return Response.json({ ok: true, failed });
}
