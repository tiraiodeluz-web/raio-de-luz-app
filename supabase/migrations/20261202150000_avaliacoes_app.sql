-- Avaliações do app (pedido de nota dentro do app): estrelas + comentário opcional.
-- O cliente grava a própria; só admin lê (aparece no painel).
create table public.avaliacoes_app (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfis(id) on delete cascade,
  estrelas smallint not null check (estrelas between 1 and 5),
  comentario text check (comentario is null or char_length(comentario) <= 1500),
  plataforma text,
  criado_em timestamptz not null default now()
);

alter table public.avaliacoes_app enable row level security;

create policy avaliacoes_inserir_propria on public.avaliacoes_app
  for insert to authenticated
  with check (usuario_id = (select auth.uid()));

create policy avaliacoes_admin_le on public.avaliacoes_app
  for select to authenticated
  using ((select public.eh_admin()));

create index avaliacoes_app_criado_em_idx on public.avaliacoes_app (criado_em desc);
