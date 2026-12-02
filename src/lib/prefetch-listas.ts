import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { buscarPaginaProdutos, chaveListaProdutos, useCatalogos, useCategorias, type FiltroProdutos } from '@/lib/produtos';

const UM_MINUTO = 60_000;

// Depois que a Home/Catálogos aparece, baixa em segundo plano a 1ª página de
// cada catálogo e categoria. Assim, ao abrir um deles pela primeira vez a
// lista já está pronta, sem o "carregando". São só dados leves (texto), sem fotos.
export function usePrefetchListas() {
  const queryClient = useQueryClient();
  const catalogos = useCatalogos().data;
  const categorias = useCategorias().data;

  useEffect(() => {
    if (!catalogos && !categorias) return;
    let cancelado = false;
    const filtros: FiltroProdutos[] = [
      ...(catalogos ?? []).slice(0, 30).map((c): FiltroProdutos => ({ tipo: 'catalogo', id: c.id, categoriaId: null })),
      ...(categorias ?? []).slice(0, 30).map((c): FiltroProdutos => ({ tipo: 'categoria', id: c.id, catalogoId: null })),
    ];

    // Espera a tela principal terminar de carregar e vai de 2 em 2, sem competir com ela.
    const timer = setTimeout(async () => {
      for (let i = 0; i < filtros.length && !cancelado; i += 2) {
        await Promise.all(
          filtros.slice(i, i + 2).map((filtro) =>
            queryClient
              .prefetchInfiniteQuery({
                queryKey: chaveListaProdutos(filtro),
                initialPageParam: 0,
                queryFn: ({ pageParam }) => buscarPaginaProdutos(filtro, pageParam),
                getNextPageParam: (ultima: { proximaPagina: number | undefined }) => ultima.proximaPagina,
                pages: 1,
                staleTime: UM_MINUTO * 10,
              })
              .catch(() => {}),
          ),
        );
      }
    }, 2500);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [catalogos, categorias, queryClient]);
}
