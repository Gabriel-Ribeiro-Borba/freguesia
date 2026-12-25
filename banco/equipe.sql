-- Lista de clientes da equipe da Freguesia. Só guarda texto cifrado no navegador.
-- O navegador nunca acessa as tabelas: usa as três funções abaixo, que exigem o código de acesso da equipe.
create table public.freguesia_equipes (
  id text primary key,                         -- resumo SHA-256 do código de acesso
  criada timestamptz not null default now()
);
create sequence public.freguesia_versao;
create table public.freguesia_itens (
  equipe text not null references public.freguesia_equipes (id) on delete cascade,
  chave text not null check (chave ~ '^[0-9a-f]{40}$'),
  dado text not null check (length(dado) <= 16000),
  mexido timestamptz not null,
  versao bigint not null default nextval('public.freguesia_versao'),
  primary key (equipe, chave)
);
create index freguesia_itens_versao on public.freguesia_itens (equipe, versao);

alter table public.freguesia_equipes enable row level security;
alter table public.freguesia_itens enable row level security;
revoke all on public.freguesia_equipes, public.freguesia_itens from public, anon, authenticated;
revoke all on sequence public.freguesia_versao from public, anon, authenticated;

create function public.freguesia_id(p_acesso text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(p_acesso, 'UTF8')), 'hex')
$$;

create function public.freguesia_criar(p_acesso text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_acesso is null or p_acesso !~ '^[0-9a-f]{64}$' then raise exception 'codigo invalido'; end if;
  perform pg_advisory_xact_lock(hashtext('freguesia_criar'));
  -- O site é público. O teto impede que visitantes encham o banco.
  if (select count(*) from public.freguesia_equipes) >= 15 then raise exception 'limite de equipes'; end if;
  insert into public.freguesia_equipes (id) values (public.freguesia_id(p_acesso));
end $$;

create function public.freguesia_salvar(p_acesso text, p_itens jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id text := public.freguesia_id(p_acesso);
begin
  if not exists (select 1 from public.freguesia_equipes where id = v_id) then raise exception 'equipe nao encontrada'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) > 100 then raise exception 'pedido invalido'; end if;
  -- Um envio por vez em cada equipe, para nenhuma versão aparecer depois de outra maior.
  perform pg_advisory_xact_lock(hashtext(v_id));
  insert into public.freguesia_itens as i (equipe, chave, dado, mexido)
  select distinct on (x.chave) v_id, x.chave, x.dado, least(x.mexido, now() + interval '5 minutes')
  from jsonb_to_recordset(p_itens) as x (chave text, dado text, mexido timestamptz)
  order by x.chave, x.mexido desc
  on conflict (equipe, chave) do update
    set dado = excluded.dado, mexido = excluded.mexido, versao = nextval('public.freguesia_versao')
    where excluded.mexido > i.mexido;
  if (select count(*) from public.freguesia_itens where equipe = v_id) > 5000 then raise exception 'lista cheia'; end if;
end $$;

create function public.freguesia_puxar(p_acesso text, p_desde bigint) returns table (dado text, versao bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_id text := public.freguesia_id(p_acesso);
begin
  if not exists (select 1 from public.freguesia_equipes where id = v_id) then raise exception 'equipe nao encontrada'; end if;
  return query select i.dado, i.versao from public.freguesia_itens i
    where i.equipe = v_id and i.versao > p_desde order by i.versao limit 500;
end $$;

revoke all on function public.freguesia_id(text), public.freguesia_criar(text), public.freguesia_salvar(text, jsonb), public.freguesia_puxar(text, bigint) from public, anon, authenticated;
grant execute on function public.freguesia_criar(text), public.freguesia_salvar(text, jsonb), public.freguesia_puxar(text, bigint) to anon;
