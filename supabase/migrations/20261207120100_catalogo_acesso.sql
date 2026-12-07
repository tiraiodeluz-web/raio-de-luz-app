create or replace function public.eh_catalogo()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and tipo = 'catalogo');
$$;

-- Leitura e escrita nas tabelas do catálogo (inclusive o que está inativo).
do $$
declare t text;
begin
  foreach t in array array['produtos', 'produto_santos', 'produto_variacoes', 'categorias', 'catalogos', 'santos', 'kits', 'kit_itens', 'banners'] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select public.eh_catalogo())) with check ((select public.eh_catalogo()))',
      t || '_catalogo_tudo', t);
  end loop;
end $$;

-- Fotos do catálogo no Storage.
create policy catalogo_equipe_escreve on storage.objects for all to authenticated
  using (bucket_id = 'catalogo' and (select public.eh_catalogo()))
  with check (bucket_id = 'catalogo' and (select public.eh_catalogo()));

-- Funções do catálogo que hoje só o admin pode chamar.
do $$
declare
  f text;
  d text;
  velho text := 'if not public.eh_admin() then';
  novo text := 'if not (public.eh_admin() or public.eh_catalogo()) then';
begin
  foreach f in array array[
    'public.importar_produtos_lote(jsonb,uuid,uuid)',
    'public.admin_salvar_kit(uuid,text,text,text,boolean,jsonb)',
    'public.admin_juntar_em_variacoes(uuid,text,jsonb)',
    'public.admin_separar_variacao(uuid)'
  ] loop
    select pg_get_functiondef(f::regprocedure) into d;
    if position(velho in d) = 0 then raise exception 'Função % mudou: ajuste a migração', f; end if;
    execute replace(d, velho, novo);
  end loop;
end $$;
