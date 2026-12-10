import { rpc } from '../../../../lib/db.js';

// Lista pública do grupo: nomes e impressões digitais (sem e-mails, sem resultados).
export async function GET(_req, { params }) {
  const { id } = await params;
  const group = await rpc('get_group', { p_id: id });
  if (!group) return Response.json({ error: 'Grupo não encontrado' }, { status: 404 });
  return Response.json(group);
}
