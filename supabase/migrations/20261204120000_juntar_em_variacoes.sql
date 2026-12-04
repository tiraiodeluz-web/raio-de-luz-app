-- Junta produtos que já existem separados (ex.: AD.050-6, AD.050-4, AD.050-5) em UM produto
-- com opções de tamanho/modelo. O principal fica com as variações; os outros são desativados,
-- e carrinhos e favoritos deles passam para o principal. Só admin.
create or replace function public.admin_juntar_em_variacoes(p_principal uuid, p_nome text, p_itens jsonb)
returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v_princ public.produtos%rowtype;
  v_prod public.produtos%rowtype;
  v_rotulos text[] := '{}';
  v_rot text;
  v_item jsonb;
  v_var uuid;
  v_n_var int := 0;
  v_n_carrinho int := 0;
  v_n_kits int := 0;
  r record;
  c record;
  v_existente uuid;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito ao admin' using errcode = '42501';
  end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) < 2 then
    raise exception 'Escolha pelo menos 2 produtos para juntar' using errcode = 'P0001';
  end if;
  select * into v_princ from public.produtos where id = p_principal;
  if not found then
    raise exception 'Produto principal não encontrado' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.produto_variacoes where produto_id = p_principal) then
    raise exception 'O produto principal já tem opções de tamanho/modelo' using errcode = 'P0001';
  end if;
  if not exists (select 1 from jsonb_array_elements(p_itens) x where (x->>'produto_id')::uuid = p_principal) then
    raise exception 'O produto principal precisa estar entre os escolhidos' using errcode = 'P0001';
  end if;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_rot := trim(coalesce(v_item->>'rotulo', ''));
    if v_rot = '' then
      raise exception 'Dê um nome para cada opção (ex.: Pequeno)' using errcode = 'P0001';
    end if;
    if lower(v_rot) = any (v_rotulos) then
      raise exception 'Opção repetida: %', v_rot using errcode = 'P0001';
    end if;
    v_rotulos := v_rotulos || lower(v_rot);
  end loop;

  -- A opção do próprio principal entra primeiro (o carrinho dele já aponta pra ela); a ordem de
  -- exibição é do menor para o maior preço.
  for r in
    select (x->>'produto_id')::uuid as pid, trim(x->>'rotulo') as rot,
           (row_number() over (order by p.preco_efetivo, p.sku) - 1)::int as ordem
      from jsonb_array_elements(p_itens) x
      join public.produtos p on p.id = (x->>'produto_id')::uuid
     order by ((x->>'produto_id')::uuid <> p_principal), p.preco_efetivo, p.sku
  loop
    select * into v_prod from public.produtos where id = r.pid;
    insert into public.produto_variacoes (produto_id, sku, rotulo, preco, preco_promocional, embalagem, imagem_url, ordem)
    values (p_principal, v_prod.sku, r.rot, v_prod.preco, v_prod.preco_promocional, v_prod.embalagem,
            case when v_prod.imagem_principal is distinct from v_princ.imagem_principal then v_prod.imagem_principal end,
            r.ordem)
    returning id into v_var;
    v_n_var := v_n_var + 1;

    if r.pid <> p_principal then
      for c in select * from public.carrinho_itens where produto_id = r.pid loop
        select id into v_existente from public.carrinho_itens
         where usuario_id = c.usuario_id and produto_id = p_principal and variacao_id = v_var
           and santo_id is not distinct from c.santo_id limit 1;
        begin
          if v_existente is not null then
            update public.carrinho_itens set quantidade = quantidade + c.quantidade where id = v_existente;
            delete from public.carrinho_itens where id = c.id;
          else
            update public.carrinho_itens set produto_id = p_principal, variacao_id = v_var where id = c.id;
          end if;
          v_n_carrinho := v_n_carrinho + 1;
        exception when others then
          delete from public.carrinho_itens where id = c.id;
        end;
      end loop;

      update public.favoritos f set produto_id = p_principal
       where f.produto_id = r.pid
         and not exists (select 1 from public.favoritos f2 where f2.usuario_id = f.usuario_id and f2.produto_id = p_principal);
      delete from public.favoritos where produto_id = r.pid;

      v_n_kits := v_n_kits + (select count(*) from public.kit_itens where produto_id = r.pid);
      update public.produtos set ativo = false where id = r.pid;
    end if;
  end loop;

  if coalesce(trim(p_nome), '') <> '' then
    update public.produtos set nome = trim(p_nome) where id = p_principal;
  end if;

  return jsonb_build_object('variacoes', v_n_var, 'carrinhos', v_n_carrinho, 'kits', v_n_kits);
end $$;

revoke execute on function public.admin_juntar_em_variacoes(uuid, text, jsonb) from public, anon;
grant execute on function public.admin_juntar_em_variacoes(uuid, text, jsonb) to authenticated;
