import { useQuery } from '@tanstack/react-query';

import { Tabela } from '../componentes/tabela';
import { CabecalhoPagina, CaixaErro, Carregando, Cartao, Etiqueta, Kpi, Vazio } from '../componentes/ui';
import { dataHora, numero } from '../lib/formato';
import { supabase } from '../lib/supabase';

type Linha = {
  id: string;
  estrelas: number;
  comentario: string | null;
  plataforma: string | null;
  criado_em: string;
  perfis: { nome: string; razao_social: string | null } | null;
};

// Notas dadas dentro do app ("Curtindo o app?"). 4–5 estrelas também foram
// mandadas para a loja; 1–3 deixam um comentário que chega só pra equipe.
export function PaginaAvaliacoes() {
  const consulta = useQuery({
    queryKey: ['avaliacoes-app'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('avaliacoes_app')
        .select('id, estrelas, comentario, plataforma, criado_em, perfis ( nome, razao_social )')
        .order('criado_em', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data as unknown as Linha[];
    },
  });

  const linhas = consulta.data ?? [];
  const media = linhas.length ? linhas.reduce((s, l) => s + l.estrelas, 0) / linhas.length : 0;

  return (
    <>
      <CabecalhoPagina titulo="Avaliações do app" descricao="O que os clientes responderam ao pedido de nota dentro do aplicativo." />
      <div className="grade grade-kpi" style={{ marginBottom: 16 }}>
        <Kpi destaque rotulo="Nota média" valor={linhas.length ? media.toFixed(1).replace('.', ',') : '—'} detalhe={`${numero(linhas.length)} avaliação(ões)`} />
        <Kpi rotulo="4 a 5 estrelas" valor={numero(linhas.filter((l) => l.estrelas >= 4).length)} />
        <Kpi rotulo="1 a 3 estrelas" valor={numero(linhas.filter((l) => l.estrelas <= 3).length)} />
      </div>
      <Cartao semCorpo>
        {consulta.isLoading ? (
          <Carregando />
        ) : consulta.error ? (
          <div className="cartao-corpo">
            <CaixaErro erro={consulta.error} tentarDeNovo={() => consulta.refetch()} />
          </div>
        ) : (
          <Tabela
            linhas={linhas}
            chaveLinha={(l) => l.id}
            vazio={<Vazio icone="⭐" titulo="Ainda sem avaliações">O pedido de nota aparece para o cliente depois de 3 aberturas do app e 1 pedido feito.</Vazio>}
            colunas={[
              { chave: 'quando', titulo: 'Quando', celula: (l) => <span className="sem-quebra">{dataHora(l.criado_em)}</span>, ordenar: (l) => l.criado_em },
              { chave: 'cliente', titulo: 'Cliente', celula: (l) => <span className="forte">{l.perfis?.razao_social || l.perfis?.nome || '—'}</span> },
              {
                chave: 'nota',
                titulo: 'Nota',
                ordenar: (l) => l.estrelas,
                celula: (l) => <Etiqueta tom={l.estrelas >= 4 ? 'sucesso' : l.estrelas === 3 ? 'aviso' : 'perigo'}>{'★'.repeat(l.estrelas)}</Etiqueta>,
              },
              { chave: 'so', titulo: 'S.O', celula: (l) => (l.plataforma === 'ios' ? 'iOS' : l.plataforma === 'android' ? 'Android' : '—') },
              { chave: 'comentario', titulo: 'Comentário', celula: (l) => <span style={{ whiteSpace: 'pre-wrap' }}>{l.comentario || '—'}</span> },
            ]}
          />
        )}
      </Cartao>
    </>
  );
}
