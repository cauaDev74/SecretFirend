create table public.groups (
  id text primary key,
  name text not null check (char_length(name) between 1 and 80),
  admin_token text not null,
  drawn boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.participants (
  id text primary key,
  group_id text not null references public.groups(id) on delete cascade,
  seq bigint generated always as identity,
  name text not null check (char_length(name) between 1 and 40),
  email text not null check (char_length(email) <= 200),
  public_key text not null,
  fingerprint text not null,
  enc_private_key text not null,
  salt text not null,
  iv text not null,
  result text,
  unique (group_id, email)
);

-- RLS sem nenhuma policy: ninguém lê as tabelas pela API. Todo acesso passa pelas funções abaixo.
alter table public.groups enable row level security;
alter table public.participants enable row level security;
revoke all on public.groups, public.participants from anon, authenticated;

create function public.create_group(p_id text, p_name text, p_admin_token text)
returns void language sql security definer set search_path = '' as $$
  insert into public.groups (id, name, admin_token) values (p_id, p_name, p_admin_token);
$$;

create function public.get_group(p_id text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', g.name,
    'drawn', g.drawn,
    'participants', coalesce(
      (select json_agg(json_build_object('name', p.name, 'fingerprint', p.fingerprint) order by p.seq)
       from public.participants p where p.group_id = g.id), '[]'::json))
  from public.groups g where g.id = p_id;
$$;

create function public.join_group(
  p_group_id text, p_id text, p_name text, p_email text, p_public_key text,
  p_fingerprint text, p_enc_private_key text, p_salt text, p_iv text)
returns text language plpgsql security definer set search_path = '' as $$
declare is_drawn boolean;
begin
  -- trava o grupo para ninguém entrar no meio de um sorteio
  select drawn into is_drawn from public.groups where id = p_group_id for update;
  if not found then return 'not_found'; end if;
  if is_drawn then return 'drawn'; end if;
  insert into public.participants (id, group_id, name, email, public_key, fingerprint, enc_private_key, salt, iv)
  values (p_id, p_group_id, p_name, p_email, p_public_key, p_fingerprint, p_enc_private_key, p_salt, p_iv);
  return 'ok';
exception when unique_violation then return 'duplicate';
end $$;

create function public.get_participant(p_id text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', p.name, 'groupName', g.name, 'fingerprint', p.fingerprint,
    'encPrivateKey', p.enc_private_key, 'salt', p.salt, 'iv', p.iv, 'result', p.result)
  from public.participants p join public.groups g on g.id = p.group_id
  where p.id = p_id;
$$;

create function public.get_draw_data(p_group_id text, p_admin_token text)
returns json language plpgsql stable security definer set search_path = '' as $$
declare g public.groups;
begin
  select * into g from public.groups where id = p_group_id and admin_token = p_admin_token;
  if not found then return json_build_object('status', 'forbidden'); end if;
  if g.drawn then return json_build_object('status', 'drawn'); end if;
  return json_build_object('status', 'ok', 'groupName', g.name, 'participants', coalesce(
    (select json_agg(json_build_object('id', p.id, 'name', p.name, 'email', p.email,
       'publicKey', p.public_key, 'fingerprint', p.fingerprint))
     from public.participants p where p.group_id = g.id), '[]'::json));
end $$;

-- p_results: { "<id do participante>": "<nome sorteado, cifrado>" }
create function public.apply_draw(p_group_id text, p_admin_token text, p_results jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  select * into g from public.groups where id = p_group_id and admin_token = p_admin_token for update;
  if not found then return 'forbidden'; end if;
  if g.drawn then return 'drawn'; end if;
  -- os resultados têm que cobrir exatamente quem está no grupo
  if (select count(*) from public.participants where group_id = g.id)
       <> (select count(*) from jsonb_object_keys(p_results))
     or exists (select 1 from public.participants where group_id = g.id and not p_results ? id)
  then return 'changed'; end if;
  update public.participants set result = p_results ->> id where group_id = g.id;
  update public.groups set drawn = true where id = g.id;
  return 'ok';
end $$;

revoke execute on function
  public.create_group(text, text, text),
  public.get_group(text),
  public.join_group(text, text, text, text, text, text, text, text, text),
  public.get_participant(text),
  public.get_draw_data(text, text),
  public.apply_draw(text, text, jsonb)
from public, authenticated;

grant execute on function
  public.create_group(text, text, text),
  public.get_group(text),
  public.join_group(text, text, text, text, text, text, text, text, text),
  public.get_participant(text),
  public.get_draw_data(text, text),
  public.apply_draw(text, text, jsonb)
to anon;
