import { useQuery } from '@tanstack/react-query';

import { supabase } from './supabase';

export type Vendedora = { id: string; nome: string; codigo: string | null; criado_em: string };

// Contas de vendedora (admin vê todas; uma vendedora só enxerga a si mesma).
export function useVendedoras() {
  return useQuery({
    queryKey: ['vendedoras-painel'],
    queryFn: async () => {
      const { data, error } = await supabase.from('perfis').select('id, nome, codigo, criado_em').eq('tipo', 'vendedora').order('nome');
      if (error) throw error;
      return data as Vendedora[];
    },
  });
}
