import { useQueryClient } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import { Image } from 'expo-image';
import { useEffect } from 'react';

import { urlImagem } from '@/lib/imagem';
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
    const porCategoria = (c: { id: string }): FiltroProdutos => ({ tipo: 'categoria', id: c.id, catalogoId: null });
    const porCatalogo = (c: { id: string }): FiltroProdutos => ({ tipo: 'catalogo', id: c.id, categoriaId: null });
    // As categorias da Home (as 10 primeiras) e os catálogos são os mais abertos: vão na frente.
    const filtros: FiltroProdutos[] = [
      ...(categorias ?? []).slice(0, 10).map(porCategoria),
      ...(catalogos ?? []).slice(0, 30).map(porCatalogo),
      ...(categorias ?? []).slice(10, 30).map(porCategoria),
    ];

    // Espera a tela principal terminar de carregar e vai de 2 em 2, sem competir com ela.
    const timer = setTimeout(async () => {
      // As fotos das primeiras linhas de cada lista também são baixadas (~12 KB cada),
      // menos em conexão paga/limitada: é a foto que fazia a 1ª abertura parecer lenta.
      const rede = await NetInfo.fetch().catch(() => null);
      const baixarFotos = !(rede?.details as { isConnectionExpensive?: boolean } | null | undefined)?.isConnectionExpensive;

      for (let i = 0; i < filtros.length && !cancelado; i += 3) {
        await Promise.all(
          filtros.slice(i, i + 3).map(async (filtro) => {
            await queryClient
              .prefetchInfiniteQuery({
                queryKey: chaveListaProdutos(filtro),
                initialPageParam: 0,
                queryFn: ({ pageParam }) => buscarPaginaProdutos(filtro, pageParam),
                getNextPageParam: (ultima: { proximaPagina: number | undefined }) => ultima.proximaPagina,
                pages: 1,
                staleTime: UM_MINUTO * 10,
              })
              .catch(() => {});
            if (!baixarFotos || cancelado) return;
            const pagina = queryClient.getQueryData<{ pages: { itens: { imagem_principal: string | null }[] }[] }>(chaveListaProdutos(filtro));
            const urls = (pagina?.pages[0]?.itens ?? [])
              .slice(0, 8)
              .map((p) => urlImagem(p.imagem_principal, 'card'))
              .filter((u): u is string => !!u);
            if (urls.length > 0) await Image.prefetch(urls, 'memory-disk').catch(() => {});
          }),
        );
      }
    }, 1200);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [catalogos, categorias, queryClient]);
}
