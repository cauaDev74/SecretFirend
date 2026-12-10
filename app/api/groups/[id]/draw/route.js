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
  // shortcut: um e-mail a cada 600 ms por causa do limite do Resend; para grupos de centenas, usar o envio em lote
  const failed = [];
  for (const [i, p] of ps.entries()) {
    if (i) await new Promise((r) => setTimeout(r, 600));
    try {
      await sendResultMail({
        to: p.email, name: p.name, groupName: data.groupName, link: `${base}/r/${p.id}`, fingerprint: p.fingerprint,
      });
    } catch (e) {
      console.error(e);
      failed.push(p.name);
    }
  }
  return Response.json({ ok: true, failed });
}
