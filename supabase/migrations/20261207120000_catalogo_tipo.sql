-- Novo tipo de acesso: catalogo (ex.: a gráfica). Mexe SÓ no que está no menu Catálogo do painel:
-- produtos, opções, santos, categorias, catálogos, kits e banners (e as fotos no Storage).
-- Não enxerga clientes, pedidos, carrinhos, equipe nem configurações.
alter type public.tipo_usuario add value if not exists 'catalogo';
