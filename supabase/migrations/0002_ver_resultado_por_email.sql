-- Permite ver o resultado pelo link do grupo com e-mail e senha.
-- auth_hash é o hash de uma chave derivada da senha: sem ela ninguém baixa os dados de outra pessoa.
alter table public.participants add column auth_hash text;

drop function public.join_group(text, text, text, text, text, text, text, text, text);

create function public.join_group(
  p_group_id text, p_id text, p_name text, p_email text, p_public_key text,
  p_fingerprint text, p_enc_private_key text, p_salt text, p_iv text, p_auth_hash text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare is_drawn boolean;
begin
  -- trava o grupo para ninguém entrar no meio de um sorteio
  select drawn into is_drawn from public.groups where id = p_group_id for update;
  if not found then return 'not_found'; end if;
  if is_drawn then return 'drawn'; end if;
  insert into public.participants (id, group_id, name, email, public_key, fingerprint, enc_private_key, salt, iv, auth_hash)
  values (p_id, p_group_id, p_name, p_email, p_public_key, p_fingerprint, p_enc_private_key, p_salt, p_iv, p_auth_hash);
  return 'ok';
exception when unique_violation then return 'duplicate';
end $$;

create function public.find_participant(p_group_id text, p_email text, p_auth_hash text)
returns json language sql stable security definer set search_path = '' as $$
  select public.get_participant(p.id)
  from public.participants p
  where p.group_id = p_group_id and p.email = p_email and p.auth_hash = p_auth_hash;
$$;

revoke execute on function
  public.join_group(text, text, text, text, text, text, text, text, text, text),
  public.find_participant(text, text, text)
from public, authenticated;

grant execute on function
  public.join_group(text, text, text, text, text, text, text, text, text, text),
  public.find_participant(text, text, text)
to anon;
