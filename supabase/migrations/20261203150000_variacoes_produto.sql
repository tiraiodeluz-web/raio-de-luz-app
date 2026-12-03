-- Variações de produto (tamanho/cor/tipo): um produto no app, vários itens vendáveis
-- (ex.: Adesivo São Bento Preto -> Pequeno R$ 2,20 / Médio R$ 4,09 / Grande R$ 5,77).
-- Cada variação tem preço, embalagem (mínimo) e foto próprios. O santo continua
-- sendo outra escolha, independente: o item do carrinho é (produto, santo, variação).

create table public.produto_variacoes (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references public.produtos(id) on delete cascade,
  sku text,
  rotulo text not null check (char_length(trim(rotulo)) > 0),
  preco numeric not null check (preco >= 0),
  preco_promocional numeric check (preco_promocional is null or preco_promocional >= 0),
  preco_efetivo numeric generated always as (
    case when coalesce(preco_promocional, 0) > 0 then preco_promocional else preco end
  ) stored,
  embalagem integer not null default 1 check (embalagem >= 1),
  imagem_url text,
  ordem integer not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (produto_id, rotulo)
);
create index produto_variacoes_produto_idx on public.produto_variacoes (produto_id, ordem);

create trigger produto_variacoes_atualizado_em before update on public.produto_variacoes
  for each row execute function public.tg_set_atualizado_em();

alter table public.produto_variacoes enable row level security;
create policy produto_variacoes_ler_publico on public.produto_variacoes for select to anon, authenticated
  using (ativo and exists (select 1 from public.produtos p where p.id = produto_variacoes.produto_id and p.ativo));
create policy produto_variacoes_ler_admin on public.produto_variacoes for select to authenticated
  using ((select public.eh_admin()));
create policy produto_variacoes_admin_insert on public.produto_variacoes for insert to authenticated
  with check ((select public.eh_admin()));
create policy produto_variacoes_admin_update on public.produto_variacoes for update to authenticated
  using ((select public.eh_admin())) with check ((select public.eh_admin()));
create policy produto_variacoes_admin_delete on public.produto_variacoes for delete to authenticated
  using ((select public.eh_admin()));

-- Marca no produto se ele tem variações; o card e as listas mostram "a partir de".
alter table public.produtos add column tem_variacoes boolean not null default false;

-- Mantém o produto em sincronia com as variações: preço = o menor, mínimo = o da mais barata.
create or replace function public.tg_variacoes_sincroniza()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare
  v_id uuid := coalesce(new.produto_id, old.produto_id);
  v_tem boolean;
  v_menor uuid;
begin
  select exists (select 1 from public.produto_variacoes where produto_id = v_id and ativo) into v_tem;
  select id into v_menor from public.produto_variacoes where produto_id = v_id and ativo order by preco_efetivo, ordem limit 1;

  update public.produtos p
     set tem_variacoes = v_tem,
         preco = case when v_tem then (select preco_efetivo from public.produto_variacoes where id = v_menor) else p.preco end,
         preco_promocional = case when v_tem then null else p.preco_promocional end,
         embalagem = case when v_tem then (select embalagem from public.produto_variacoes where id = v_menor) else p.embalagem end
   where p.id = v_id;

  -- Itens que já estavam no carrinho sem variação passam para a mais barata (o preço que valia antes).
  if v_tem then
    begin
      update public.carrinho_itens set variacao_id = v_menor where produto_id = v_id and variacao_id is null;
    exception when others then
      null;
    end;
  end if;
  return coalesce(new, old);
end $$;

-- Carrinho e pedido guardam a variação escolhida.
alter table public.carrinho_itens add column variacao_id uuid references public.produto_variacoes(id) on delete cascade;
drop index public.carrinho_itens_unico;
create unique index carrinho_itens_unico on public.carrinho_itens
  (usuario_id, produto_id, coalesce(santo_id, '00000000-0000-0000-0000-000000000000'::uuid), coalesce(variacao_id, '00000000-0000-0000-0000-000000000000'::uuid));

alter table public.pedido_itens add column variacao_id uuid references public.produto_variacoes(id) on delete set null;
alter table public.pedido_itens add column variacao_nome text;

create trigger produto_variacoes_sincroniza after insert or update or delete on public.produto_variacoes
  for each row execute function public.tg_variacoes_sincroniza();

-- Valida o item do carrinho: produto com variação exige escolher uma; o mínimo é o da variação.
create or replace function public.tg_carrinho_valida()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare
  p public.produtos%rowtype;
  v public.produto_variacoes%rowtype;
  v_emb integer;
begin
  select * into p from public.produtos where id = new.produto_id;
  if not found or not p.ativo then
    raise exception 'Produto indisponível' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.produto_variacoes where produto_id = p.id and ativo) then
    select * into v from public.produto_variacoes where id = new.variacao_id and produto_id = p.id and ativo;
    if not found then
      raise exception 'Escolha a variação do produto (tamanho/modelo)' using errcode = 'P0001';
    end if;
    v_emb := v.embalagem;
  else
    new.variacao_id := null;
    v_emb := p.embalagem;
  end if;

  if new.quantidade % v_emb <> 0 then
    raise exception 'A quantidade deve ser múltiplo de % (embalagem)', v_emb using errcode = 'P0001';
  end if;
  if not p.personalizavel then
    new.santo_id := null;
  elsif new.santo_id is not null
        and exists (select 1 from public.produto_santos where produto_id = p.id)
        and not exists (select 1 from public.produto_santos where produto_id = p.id and santo_id = new.santo_id) then
    raise exception 'Santo não disponível para este produto' using errcode = 'P0001';
  end if;
  return new;
end $$;

-- Adicionar ao carrinho agora aceita a variação (obrigatória quando o produto tem).
drop function public.adicionar_ao_carrinho(uuid, integer, uuid, text);
create function public.adicionar_ao_carrinho(
  p_produto_id uuid,
  p_quantidade integer default null,
  p_santo_id uuid default null,
  p_personalizacao text default null,
  p_variacao_id uuid default null
) returns public.carrinho_itens
language plpgsql set search_path to 'public' as $$
declare
  v_emb integer;
  v_pers boolean;
  v_santo_codigo text;
  v_personalizacao text;
  v_item public.carrinho_itens;
  v_tem_var boolean;
begin
  if not public.pode_comprar() then
    raise exception 'Cadastro ainda não aprovado' using errcode = '42501';
  end if;
  select embalagem, personalizavel into v_emb, v_pers from public.produtos where id = p_produto_id;
  if v_emb is null then
    raise exception 'Produto indisponível' using errcode = 'P0001';
  end if;

  select exists (select 1 from public.produto_variacoes where produto_id = p_produto_id and ativo) into v_tem_var;
  if v_tem_var then
    select embalagem into v_emb from public.produto_variacoes where id = p_variacao_id and produto_id = p_produto_id and ativo;
    if v_emb is null then
      raise exception 'Escolha a variação do produto (tamanho/modelo)' using errcode = 'P0001';
    end if;
  else
    p_variacao_id := null;
  end if;

  if not v_pers then p_santo_id := null; end if;
  if p_santo_id is not null then
    select codigo into v_santo_codigo from public.santos where id = p_santo_id;
  end if;

  v_personalizacao := nullif(trim(p_personalizacao), '');
  if v_santo_codigo = '15' and v_personalizacao is null then
    raise exception 'Informe como você quer a personalização' using errcode = 'P0001';
  end if;
  if v_santo_codigo <> '15' then
    v_personalizacao := null;
  end if;

  update public.carrinho_itens
     set quantidade = quantidade + coalesce(p_quantidade, v_emb)
   where usuario_id = auth.uid() and produto_id = p_produto_id
     and santo_id is not distinct from p_santo_id
     and variacao_id is not distinct from p_variacao_id
     and personalizacao is not distinct from v_personalizacao
  returning * into v_item;

  if not found then
    insert into public.carrinho_itens (usuario_id, produto_id, santo_id, variacao_id, quantidade, personalizacao)
    values (auth.uid(), p_produto_id, p_santo_id, p_variacao_id, coalesce(p_quantidade, v_emb), v_personalizacao)
    returning * into v_item;
  end if;
  return v_item;
end $$;
revoke execute on function public.adicionar_ao_carrinho(uuid, integer, uuid, text, uuid) from public, anon;
grant execute on function public.adicionar_ao_carrinho(uuid, integer, uuid, text, uuid) to authenticated;

-- Copia os itens do carrinho para o pedido, já com a variação e o preço dela.
create or replace function public.pedido_copiar_itens(p_pedido_id uuid, p_uid uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  insert into public.pedido_itens (pedido_id, produto_id, santo_id, variacao_id, variacao_nome, sku, produto_nome, santo_nome,
                                   imagem_url, quantidade, preco_unitario, subtotal, personalizacao)
  select p_pedido_id, p.id, s.id, v.id, v.rotulo, coalesce(v.sku, p.sku), p.nome, s.nome,
         coalesce(ps.foto_url, s.foto_url, v.imagem_url, p.imagem_principal),
         ci.quantidade, coalesce(v.preco_efetivo, p.preco_efetivo), ci.quantidade * coalesce(v.preco_efetivo, p.preco_efetivo),
         ci.personalizacao
    from public.carrinho_itens ci
    join public.produtos p on p.id = ci.produto_id and p.ativo
    left join public.produto_variacoes v on v.id = ci.variacao_id
    left join public.santos s on s.id = ci.santo_id
    left join public.produto_santos ps on ps.produto_id = p.id and ps.santo_id = s.id
   where ci.usuario_id = p_uid and (ci.variacao_id is null or v.ativo)
   order by ci.criado_em;
end $$;

-- criar_pedido: o subtotal usa o preço da variação.
do $$
declare d text; velho text; novo text;
begin
  select pg_get_functiondef('public.criar_pedido(uuid,text,text)'::regprocedure) into d;
  velho := 'coalesce(sum(ci.quantidade * p.preco_efetivo), 0) into v_qtd_itens, v_subtotal from public.carrinho_itens ci join public.produtos p on p.id = ci.produto_id and p.ativo where ci.usuario_id = v_uid';
  novo  := 'coalesce(sum(ci.quantidade * coalesce(v.preco_efetivo, p.preco_efetivo)), 0) into v_qtd_itens, v_subtotal from public.carrinho_itens ci join public.produtos p on p.id = ci.produto_id and p.ativo left join public.produto_variacoes v on v.id = ci.variacao_id where ci.usuario_id = v_uid and (ci.variacao_id is null or v.ativo)';
  if position(velho in d) = 0 then raise exception 'criar_pedido mudou: ajuste a migração'; end if;
  execute replace(d, velho, novo);
end $$;

-- Carrinhos abandonados (painel/app) e o aviso por push: valor com o preço da variação.
create or replace function public.carrinhos_abandonados()
returns table(usuario_id uuid, codigo text, nome text, razao_social text, telefone text, ultimo_acesso timestamptz,
              ultimo_produto_carrinho timestamptz, itens bigint, valor numeric, whatsapp_enviado boolean)
language sql stable security definer set search_path to 'public' as $$
  select pf.id, pf.codigo, pf.nome, pf.razao_social, pf.telefone,
         pf.ultimo_acesso, pf.ultimo_produto_carrinho,
         count(ci.id), sum(ci.quantidade * coalesce(v.preco_efetivo, p.preco_efetivo)),
         (pf.carrinho_msg_60min_em is not null)
    from public.carrinho_itens ci
    join public.perfis pf on pf.id = ci.usuario_id
    join public.produtos p on p.id = ci.produto_id
    left join public.produto_variacoes v on v.id = ci.variacao_id
   where public.eh_admin() or (public.eh_vendedora() and pf.vendedora_id = auth.uid())
   group by pf.id
   order by pf.ultimo_produto_carrinho desc nulls last;
$$;

do $$
declare d text; velho text; novo text;
begin
  select pg_get_functiondef('privado.processar_carrinhos_abandonados()'::regprocedure) into d;
  velho := 'select coalesce(sum(ci.quantidade * p.preco_efetivo), 0)
              from public.carrinho_itens ci join public.produtos p on p.id = ci.produto_id
             where ci.usuario_id = pf.id';
  novo  := 'select coalesce(sum(ci.quantidade * coalesce(v.preco_efetivo, p.preco_efetivo)), 0)
              from public.carrinho_itens ci join public.produtos p on p.id = ci.produto_id
              left join public.produto_variacoes v on v.id = ci.variacao_id
             where ci.usuario_id = pf.id';
  if position(velho in d) = 0 then raise exception 'processar_carrinhos_abandonados mudou: ajuste a migração'; end if;
  execute replace(d, velho, novo);
end $$;

-- Carrinho compartilhado e "repetir pedido" levam a variação junto.
do $$
declare d text; velho text; novo text;
begin
  select pg_get_functiondef('public.compartilhar_carrinho()'::regprocedure) into d;
  velho := '''santo_id'', santo_id,';
  novo  := '''santo_id'', santo_id, ''variacao_id'', variacao_id,';
  if position(velho in d) = 0 then raise exception 'compartilhar_carrinho mudou: ajuste a migração'; end if;
  execute replace(d, velho, novo);
end $$;

drop function public.carrinho_compartilhado_itens_v2(uuid);
create function public.carrinho_compartilhado_itens_v2(p_id uuid)
returns table(produto_id uuid, nome text, sku text, preco numeric, preco_promocional numeric, imagem_principal text,
              embalagem integer, quantidade integer, santo_id uuid, santo_nome text, personalizacao text,
              variacao_id uuid, variacao_rotulo text)
language sql stable set search_path to 'public' as $$
  select p.id, p.nome, coalesce(v.sku, p.sku), coalesce(v.preco, p.preco), case when v.id is not null then v.preco_promocional else p.preco_promocional end,
         coalesce(v.imagem_url, p.imagem_principal), coalesce(v.embalagem, p.embalagem),
         (item->>'quantidade')::int, s.id, s.nome, item->>'personalizacao', v.id, v.rotulo
  from public.carrinhos_compartilhados cc
  cross join lateral jsonb_array_elements(cc.itens) as item
  join public.produtos p on p.id = (item->>'produto_id')::uuid and p.ativo
  left join public.produto_variacoes v on v.id = nullif(item->>'variacao_id', '')::uuid and v.ativo
  left join public.santos s on s.id = (item->>'santo_id')::uuid
  where cc.id = p_id;
$$;
grant execute on function public.carrinho_compartilhado_itens_v2(uuid) to anon, authenticated;

create or replace function public.repetir_pedido(p_pedido_id uuid)
returns table(itens_adicionados integer, itens_indisponiveis integer)
language plpgsql security definer set search_path to 'public' as $$
declare
  v_dono uuid;
  v_add int := 0;
  r record;
begin
  select cliente_id into v_dono from public.pedidos where id = p_pedido_id;
  if v_dono is null or v_dono <> auth.uid() then
    raise exception 'Pedido nao encontrado' using errcode = 'P0001';
  end if;

  for r in
    select pi.produto_id, pi.santo_id, pi.variacao_id, pi.quantidade, pi.personalizacao
    from public.pedido_itens pi
    join public.produtos p on p.id = pi.produto_id and p.ativo
    where pi.pedido_id = p_pedido_id
      and (pi.santo_id is null
           or exists (select 1 from public.produto_santos ps where ps.produto_id = pi.produto_id and ps.santo_id = pi.santo_id))
      and ((pi.variacao_id is not null and exists (select 1 from public.produto_variacoes v where v.id = pi.variacao_id and v.ativo))
           or (pi.variacao_id is null and not exists (select 1 from public.produto_variacoes v where v.produto_id = pi.produto_id and v.ativo)))
  loop
    update public.carrinho_itens
       set quantidade = quantidade + r.quantidade
     where usuario_id = auth.uid() and produto_id = r.produto_id
       and santo_id is not distinct from r.santo_id
       and variacao_id is not distinct from r.variacao_id
       and personalizacao is not distinct from r.personalizacao;
    if not found then
      insert into public.carrinho_itens (usuario_id, produto_id, santo_id, variacao_id, quantidade, personalizacao)
      values (auth.uid(), r.produto_id, r.santo_id, r.variacao_id, r.quantidade, r.personalizacao);
    end if;
    v_add := v_add + 1;
  end loop;

  return query
  select v_add,
    (select count(*)::int from public.pedido_itens where pedido_id = p_pedido_id) - v_add;
end;
$$;

-- Importação de planilha: cada produto pode trazer "variacoes" [{sku, rotulo, preco, embalagem, imagem}].
do $$
declare d text; velho text; novo text;
begin
  select pg_get_functiondef('public.importar_produtos_lote(jsonb,uuid,uuid)'::regprocedure) into d;
  velho := '  return jsonb_build_object(''criados'', v_criados, ''atualizados'', v_atualizados, ''santos'', v_santos);';
  novo  := '  return jsonb_build_object(''criados'', v_criados, ''atualizados'', v_atualizados, ''santos'', v_santos, ''variacoes'', v_variacoes);';
  if position(velho in d) = 0 then raise exception 'importar_produtos_lote mudou (retorno)'; end if;
  d := replace(d, velho, novo);

  velho := '  v_catalogo uuid;
begin';
  novo  := '  v_catalogo uuid;
  v_variacoes integer := 0;
begin';
  if position(velho in d) = 0 then raise exception 'importar_produtos_lote mudou (declare)'; end if;
  d := replace(d, velho, novo);

  velho := '    if v_tem_santos then
      insert into public.produto_santos';
  novo  := '    if jsonb_array_length(coalesce(v_item->''variacoes'', ''[]''::jsonb)) > 0 then
      insert into public.produto_variacoes (produto_id, sku, rotulo, preco, embalagem, imagem_url, ordem)
      select v_id, nullif(trim(x.value->>''sku''), ''''), trim(x.value->>''rotulo''), (x.value->>''preco'')::numeric,
             greatest(coalesce((x.value->>''embalagem'')::integer, 1), 1), nullif(x.value->>''imagem'', ''''), (x.ordinality - 1)::integer
        from jsonb_array_elements(v_item->''variacoes'') with ordinality as x(value, ordinality)
       where coalesce(trim(x.value->>''rotulo''), '''') <> '''' and (x.value->>''preco'') is not null
      on conflict (produto_id, rotulo) do update
        set sku = excluded.sku, preco = excluded.preco, embalagem = excluded.embalagem,
            imagem_url = coalesce(excluded.imagem_url, public.produto_variacoes.imagem_url),
            ordem = excluded.ordem, ativo = true;
      get diagnostics v_n = row_count;
      v_variacoes := v_variacoes + v_n;
    end if;

    if v_tem_santos then
      insert into public.produto_santos';
  if position(velho in d) = 0 then raise exception 'importar_produtos_lote mudou (santos)'; end if;
  d := replace(d, velho, novo);
  execute d;
end $$;
