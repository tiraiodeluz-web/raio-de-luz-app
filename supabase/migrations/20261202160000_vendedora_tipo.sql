-- Novo tipo de acesso: vendedora (só vê os clientes atribuídos a ela).
-- Fica em migração separada: um valor novo de enum só pode ser usado depois do commit.
alter type public.tipo_usuario add value if not exists 'vendedora';
