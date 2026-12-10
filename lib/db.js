// Todo acesso ao banco passa pelas funções SQL de supabase/migrations (as tabelas têm RLS fechado).
// SUPABASE_KEY é a chave publicável; fica só no servidor.
export async function rpc(fn, args) {
  const { SUPABASE_URL, SUPABASE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('Defina SUPABASE_URL e SUPABASE_KEY');
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    cache: 'no-store',
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase ${fn} ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}
