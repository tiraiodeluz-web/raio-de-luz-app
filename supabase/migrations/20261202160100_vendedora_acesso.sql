-- Acesso "vendedora": enxerga apenas os clientes ligados a ela (perfis.vendedora_id)
-- e o que for desses clientes — somente leitura. Quem atribui é o admin.

alter table public.perfis add column vendedora_id uuid references public.perfis(id) on delete set null;
create index perfis_vendedora_id_idx on public.perfis (vendedora_id) where vendedora_id is not null;

create or replace function public.eh_vendedora()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and tipo = 'vendedora');
$$;

-- A vendedora logada é a responsável por este cliente?
create or replace function public.sou_vendedora_de(p_cliente uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.eh_vendedora()
     and exists (select 1 from public.perfis where id = p_cliente and tipo = 'cliente' and vendedora_id = auth.uid());
$$;

-- Só o admin define a vendedora de um cliente.
create or replace function public.tg_perfis_protege_campos()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if public.eh_admin() or auth.uid() is null or current_setting('app.interno', true) = '1' then
    if new.cadastro_aprovado and not old.cadastro_aprovado then
      new.aprovado_em := now();
    end if;
    return new;
  end if;
  if new.tipo is distinct from old.tipo
     or new.cadastro_aprovado is distinct from old.cadastro_aprovado
     or new.aprovado_em is distinct from old.aprovado_em
     or new.codigo is distinct from old.codigo
     or new.cnpj is distinct from old.cnpj
     or new.carrinho_msg_60min_em is distinct from old.carrinho_msg_60min_em
     or new.carrinho_msg_1dia_em is distinct from old.carrinho_msg_1dia_em
     or new.ultimo_produto_carrinho is distinct from old.ultimo_produto_carrinho
     or new.bubble_id is distinct from old.bubble_id
     or new.limite_credito is distinct from old.limite_credito
     or new.versao_app is distinct from old.versao_app
     or new.vendedora_id is distinct from old.vendedora_id then
    raise exception 'Sem permissão para alterar estes campos' using errcode = '42501';
  end if;
  return new;
end $$;

-- Leitura (somente) dos dados dos clientes dela.
create policy perfis_vendedora_ler on public.perfis for select to authenticated
  using (vendedora_id = (select auth.uid()) and (select public.eh_vendedora()));
create policy pedidos_vendedora_ler on public.pedidos for select to authenticated
  using ((select public.sou_vendedora_de(cliente_id)));
create policy pedido_itens_vendedora_ler on public.pedido_itens for select to authenticated
  using (exists (select 1 from public.pedidos p where p.id = pedido_itens.pedido_id and (select public.sou_vendedora_de(p.cliente_id))));
create policy carrinho_vendedora_ler on public.carrinho_itens for select to authenticated
  using ((select public.sou_vendedora_de(usuario_id)));
create policy enderecos_vendedora_ler on public.enderecos for select to authenticated
  using ((select public.sou_vendedora_de(usuario_id)));
create policy assistente_mensagens_vendedora_ler on public.assistente_mensagens for select to authenticated
  using ((select public.sou_vendedora_de(usuario_id)));
create policy assistente_uso_vendedora_ler on public.assistente_uso for select to authenticated
  using ((select public.sou_vendedora_de(usuario_id)));
create policy produto_visualizacoes_vendedora_ler on public.produto_visualizacoes for select to authenticated
  using ((select public.sou_vendedora_de(usuario_id)));
create policy dispositivos_vendedora_ler on public.dispositivos_push for select to authenticated
  using ((select public.sou_vendedora_de(usuario_id)));
create policy pontos_movimentos_vendedora_ler on public.pontos_movimentos for select to authenticated
  using ((select public.sou_vendedora_de(usuario_id)));

-- Carrinhos abandonados: admin vê todos; vendedora só os dos clientes dela.
create or replace function public.carrinhos_abandonados()
returns table(usuario_id uuid, codigo text, nome text, razao_social text, telefone text, ultimo_acesso timestamptz,
              ultimo_produto_carrinho timestamptz, itens bigint, valor numeric, whatsapp_enviado boolean)
language sql stable security definer set search_path to 'public' as $$
  select pf.id, pf.codigo, pf.nome, pf.razao_social, pf.telefone,
         pf.ultimo_acesso, pf.ultimo_produto_carrinho,
         count(ci.id), sum(ci.quantidade * p.preco_efetivo),
         (pf.carrinho_msg_60min_em is not null)
    from public.carrinho_itens ci
    join public.perfis pf on pf.id = ci.usuario_id
    join public.produtos p on p.id = ci.produto_id
   where public.eh_admin() or (public.eh_vendedora() and pf.vendedora_id = auth.uid())
   group by pf.id
   order by pf.ultimo_produto_carrinho desc nulls last;
$$;

-- Relatório de clientes: admin vê todos; vendedora só os dela.
create or replace function public.relatorio_clientes()
returns table(cliente_id uuid, nome text, razao_social text, telefone text, cidade text, uf text, codigo text,
              aprovado boolean, cadastrado_em timestamptz, ultimo_acesso timestamptz, pedidos bigint,
              total_gasto numeric, ticket_medio numeric, primeira_compra timestamptz, ultima_compra timestamptz,
              dias_sem_comprar integer, intervalo_medio_dias numeric)
language plpgsql stable security definer set search_path to 'public' as $$
#variable_conflict use_column
begin
  if not (public.eh_admin() or public.eh_vendedora()) then
    raise exception 'Acesso restrito' using errcode = '42501';
  end if;
  return query
  select pf.id, pf.nome, pf.razao_social, pf.telefone, pf.cidade, pf.uf, pf.codigo,
         pf.cadastro_aprovado, pf.criado_em, pf.ultimo_acesso,
         count(pe.id), coalesce(sum(pe.total), 0), coalesce(round(avg(pe.total), 2), 0),
         min(pe.criado_em), max(pe.criado_em),
         ((now() at time zone 'America/Sao_Paulo')::date - (max(pe.criado_em) at time zone 'America/Sao_Paulo')::date)::integer,
         case when count(pe.id) > 1
              then round((extract(epoch from max(pe.criado_em) - min(pe.criado_em)) / 86400 / (count(pe.id) - 1))::numeric, 1)
         end
    from public.perfis pf
    left join public.pedidos pe on pe.cliente_id = pf.id and pe.status <> 'cancelado'
   where pf.tipo = 'cliente'
     and (public.eh_admin() or pf.vendedora_id = auth.uid())
   group by pf.id;
end $$;

-- Números da tela inicial do app: vendedora vê só os dos clientes dela.
create or replace function public.metricas_admin()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare
  hoje timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  r jsonb;
begin
  if not (public.eh_admin() or public.eh_vendedora()) then
    raise exception 'Acesso restrito' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'pedidos_total',        count(*),
    'pedidos_hoje',         count(*) filter (where criado_em >= hoje),
    'faturamento_total',    coalesce(sum(total) filter (where status <> 'cancelado'), 0),
    'faturamento_hoje',     coalesce(sum(total) filter (where status <> 'cancelado' and criado_em >= hoje), 0),
    'aguardando',           count(*) filter (where status = 'aguardando_pagamento'),
    'em_separacao',         count(*) filter (where status = 'em_separacao'),
    'enviados',             count(*) filter (where status = 'enviado'),
    'cancelados',           count(*) filter (where status = 'cancelado'),
    'carrinhos_abandonados', (select count(distinct ci.usuario_id) from public.carrinho_itens ci
                               where public.eh_admin() or public.sou_vendedora_de(ci.usuario_id)),
    'cadastros_pendentes',  (select count(*) from public.perfis where not cadastro_aprovado and tipo = 'cliente' and public.eh_admin())
  ) into r
  from public.pedidos pe
  where public.eh_admin() or public.sou_vendedora_de(pe.cliente_id);
  return r;
end $$;
