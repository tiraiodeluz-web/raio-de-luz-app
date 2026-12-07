import { useQuery } from '@tanstack/react-query';

import { supabase } from './supabase';

export type Vendedora = { id: string; nome: string; codigo: string | null; criado_em: string; ultimo_acesso: string | null };

// Contas de vendedora (admin vê todas; uma vendedora só enxerga a si mesma).
export function useVendedoras(tipo: 'vendedora' | 'catalogo' = 'vendedora') {
  return useQuery({
    queryKey: [tipo === 'vendedora' ? 'vendedoras-painel' : 'acessos-catalogo-painel'],
    queryFn: async () => {
      const { data, error } = await supabase.from('perfis').select('id, nome, codigo, criado_em, ultimo_acesso').eq('tipo', tipo).order('nome');
      if (error) throw error;
      return data as Vendedora[];
    },
  });
}
