import { db } from '../../../../lib/db.js';

// Lista pública do grupo: nomes e impressões digitais (sem e-mails, sem resultados).
export async function GET(_req, { params }) {
  const { id } = await params;
  const g = db.prepare('SELECT name, drawn FROM groups WHERE id = ?').get(id);
  if (!g) return Response.json({ error: 'Grupo não encontrado' }, { status: 404 });
  const participants = db.prepare('SELECT name, fingerprint FROM participants WHERE group_id = ? ORDER BY rowid').all(id);
  return Response.json({ name: g.name, drawn: !!g.drawn, participants });
}
