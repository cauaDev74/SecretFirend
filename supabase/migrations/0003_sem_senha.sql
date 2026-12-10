-- Entrar passa a pedir só o nome. Nome não pode repetir no grupo, senão "você tirou Ana" fica ambíguo.
alter table public.participants alter column email drop not null;
create unique index participants_nome_unico on public.participants (group_id, lower(name));
drop function public.find_participant(text, text, text);
