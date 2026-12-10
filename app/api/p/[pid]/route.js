import { rpc } from '../../../../lib/db.js';

// Devolve só material cifrado: sem a senha do participante, nada disso revela o resultado.
export async function GET(_req, { params }) {
  const { pid } = await params;
  const participant = await rpc('get_participant', { p_id: pid });
  if (!participant) return Response.json({ error: 'Participante não encontrado' }, { status: 404 });
  return Response.json(participant);
}
