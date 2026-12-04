import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { useAvisar } from '../componentes/avisos';
import { Botao, CabecalhoPagina, Caixa, CaixaErro, Carregando, Cartao, Entrada, Etiqueta, Miniatura, Vazio } from '../componentes/ui';
import { buscarTodos } from '../lib/buscar-todos';
import { mensagemErro } from '../lib/erros';
import { numero, reais } from '../lib/formato';
import { supabase } from '../lib/supabase';

type Produto = {
  id: string;
  sku: string;
  nome: string;
  preco: number;
  preco_efetivo: number | null;
  embalagem: number;
  imagem_principal: string | null;
  personalizavel: boolean;
};

type Familia = { base: string; produtos: Produto[]; nome: string; rotulos: Record<string, string>; forte: boolean };

const palavras = (t: string) => t.trim().split(/\s+/).filter(Boolean);
const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Sugere o nome do produto (parte comum dos nomes) e o nome de cada opção (parte que muda).
// Ex.: "Terço de Pulso Cristal de Vidro Vermelho" / "... Preto" -> nome "Terço de Pulso Cristal de Vidro", opções "Vermelho" / "Preto".
function sugerir(produtos: Produto[]): Pick<Familia, 'nome' | 'rotulos' | 'forte'> {
  const listas = produtos.map((p) => palavras(p.nome));
  const iguais = new Set(produtos.map((p) => norm(p.nome))).size === 1;
  if (iguais) return { nome: produtos[0].nome, rotulos: Object.fromEntries(produtos.map((p) => [p.id, ''])), forte: true };

  const menor = Math.min(...listas.map((l) => l.length));
  let ini = 0;
  while (ini < menor && listas.every((l) => norm(l[ini]) === norm(listas[0][ini]))) ini++;
  let fim = 0;
  while (fim < menor - ini && listas.every((l) => norm(l[l.length - 1 - fim]) === norm(listas[0][listas[0].length - 1 - fim]))) fim++;

  const comum = [...listas[0].slice(0, ini), ...(fim ? listas[0].slice(listas[0].length - fim) : [])];
  const rotulos = Object.fromEntries(produtos.map((p, i) => [p.id, listas[i].slice(ini, listas[i].length - fim).join(' ')]));
  if (comum.length === 0) return { nome: produtos[0].nome, rotulos: Object.fromEntries(produtos.map((p) => [p.id, p.nome])), forte: false };
  return { nome: comum.join(' '), rotulos, forte: true };
}

// Mostra os produtos que já existem separados (códigos como AD.050-4, AD.050-5, AD.050-6) e deixa
// juntar em um produto só com opções (Pequeno, Médio, Grande...).
export function PaginaAgruparVariacoes() {
  const avisar = useAvisar();
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState('');
  const [soFortes, setSoFortes] = useState(true);
  const [limite, setLimite] = useState(15);
  const [feitas, setFeitas] = useState<Set<string>>(new Set());

  const consulta = useQuery({
    queryKey: ['agrupar-variacoes'],
    queryFn: () =>
      buscarTodos<Produto>((de, ate) =>
        supabase
          .from('produtos')
          .select('id, sku, nome, preco, preco_efetivo, embalagem, imagem_principal, personalizavel')
          .eq('ativo', true)
          .eq('tem_variacoes', false)
          .order('sku')
          .range(de, ate),
      ),
  });

  const familias = useMemo(() => {
    const mapa = new Map<string, Produto[]>();
    for (const p of consulta.data ?? []) {
      if (!/-\d+$/.test(p.sku)) continue;
      const base = p.sku.replace(/-[^-]*$/, '');
      mapa.set(base, [...(mapa.get(base) ?? []), p]);
    }
    return [...mapa.entries()]
      .filter(([, ps]) => ps.length >= 2)
      .map(([base, produtos]): Familia => ({ base, produtos, ...sugerir(produtos) }))
      .sort((a, b) => Number(b.forte) - Number(a.forte) || a.base.localeCompare(b.base));
  }, [consulta.data]);

  const termo = norm(busca);
  const visiveis = familias.filter(
    (f) => !feitas.has(f.base) && (!soFortes || f.forte) && (!termo || norm(`${f.base} ${f.produtos.map((p) => p.nome).join(' ')}`).includes(termo)),
  );

  return (
    <>
      <CabecalhoPagina
        titulo="Agrupar variações"
        descricao="Produtos que hoje aparecem separados (ex.: AD.050-4, AD.050-5, AD.050-6) viram UM produto com opções de tamanho ou modelo. Confira o nome de cada opção e toque em Juntar."
      />
      <div className="filtros">
        <label className="campo busca">
          <span>Buscar</span>
          <Entrada placeholder="Código ou nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <Caixa marcado={soFortes} aoMudar={setSoFortes} rotulo="Só sugestões com nome parecido" />
      </div>

      {consulta.isLoading ? (
        <Carregando />
      ) : consulta.error ? (
        <CaixaErro erro={consulta.error} tentarDeNovo={() => consulta.refetch()} />
      ) : visiveis.length === 0 ? (
        <Vazio icone="🧩" titulo="Nenhuma família para agrupar">
          {soFortes ? 'Desmarque "Só sugestões com nome parecido" para ver todas.' : 'Tudo certo por aqui.'}
        </Vazio>
      ) : (
        <div className="pilha g">
          <p className="texto-3 pequeno">
            {numero(visiveis.length)} família(s). Juntar desativa os outros produtos da família e leva carrinhos e favoritos dos clientes para o produto principal.
          </p>
          {visiveis.slice(0, limite).map((f) => (
            <CartaoFamilia
              key={f.base}
              familia={f}
              aoJuntar={() => {
                setFeitas((s) => new Set(s).add(f.base));
                queryClient.invalidateQueries({ queryKey: ['agrupar-variacoes'] });
                queryClient.invalidateQueries({ queryKey: ['produtos'] });
              }}
              avisar={avisar}
            />
          ))}
          {visiveis.length > limite ? (
            <div>
              <Botao onClick={() => setLimite((l) => l + 15)}>Mostrar mais</Botao>
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}

function CartaoFamilia({ familia, aoJuntar, avisar }: { familia: Familia; aoJuntar: () => void; avisar: ReturnType<typeof useAvisar> }) {
  // Quem tem santos fica de fora por padrão: os santos dos outros produtos não são levados.
  const [marcados, setMarcados] = useState<Set<string>>(() => new Set(familia.produtos.filter((p, i) => i === 0 || !p.personalizavel).map((p) => p.id)));
  const [rotulos, setRotulos] = useState<Record<string, string>>(familia.rotulos);
  const [nome, setNome] = useState(familia.nome);
  const [juntando, setJuntando] = useState(false);

  const escolhidos = familia.produtos.filter((p) => marcados.has(p.id));
  const principal = escolhidos[0];

  async function juntar() {
    if (escolhidos.length < 2) return avisar('Marque pelo menos 2 produtos.', 'erro');
    if (escolhidos.some((p) => !rotulos[p.id]?.trim())) return avisar('Dê um nome para cada opção (ex.: Pequeno).', 'erro');
    if (!nome.trim()) return avisar('Informe o nome do produto.', 'erro');
    if (!confirm(`Juntar ${escolhidos.length} produtos em "${nome.trim()}"?\n\nO produto principal será ${principal.sku}. Os outros ficam desativados.`)) return;
    setJuntando(true);
    const { data, error } = await supabase.rpc('admin_juntar_em_variacoes', {
      p_principal: principal.id,
      p_nome: nome.trim(),
      p_itens: escolhidos.map((p) => ({ produto_id: p.id, rotulo: rotulos[p.id].trim() })),
    });
    setJuntando(false);
    if (error) return avisar(mensagemErro(error), 'erro');
    const r = data as { variacoes: number; carrinhos: number; kits: number };
    avisar(`${r.variacoes} opções criadas em ${principal.sku}.${r.kits ? ` Atenção: ${r.kits} item(ns) de kit usavam os produtos desativados.` : ''}`, 'sucesso');
    aoJuntar();
  }

  return (
    <Cartao
      titulo={
        <div style={{ flex: 1 }}>
          <h2>
            {familia.base} <span className="texto-3 pequeno">· {familia.produtos.length} produtos</span>
          </h2>
          {!familia.forte ? <Etiqueta tom="aviso">Nomes bem diferentes: confira se são mesmo opções do mesmo produto</Etiqueta> : null}
        </div>
      }
      acoes={
        <Botao variante="primario" carregando={juntando} onClick={juntar}>
          Juntar {escolhidos.length > 1 ? `${escolhidos.length} ` : ''}em um produto
        </Botao>
      }>
      <div className="pilha">
        <label className="campo">
          <span>Nome do produto (como aparece no app)</span>
          <Entrada value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <div className="tabela-caixa">
          <table className="tabela">
            <thead>
              <tr>
                <th />
                <th>Produto atual</th>
                <th className="num">Preço</th>
                <th className="num">Mín.</th>
                <th>Nome da opção</th>
              </tr>
            </thead>
            <tbody>
              {familia.produtos.map((p) => (
                <tr key={p.id} style={marcados.has(p.id) ? undefined : { opacity: 0.5 }}>
                  <td>
                    <Caixa
                      marcado={marcados.has(p.id)}
                      aoMudar={(v) =>
                        setMarcados((s) => {
                          const n = new Set(s);
                          if (v) n.add(p.id);
                          else n.delete(p.id);
                          return n;
                        })
                      }
                    />
                  </td>
                  <td>
                    <div className="celula-produto">
                      <Miniatura url={p.imagem_principal} />
                      <div>
                        <div className="nome">{p.nome}</div>
                        <div className="sub">
                          {p.sku}
                          {p.personalizavel ? ' · tem santos' : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="num">{reais(p.preco_efetivo ?? p.preco)}</td>
                  <td className="num">{p.embalagem}</td>
                  <td>
                    <Entrada
                      value={rotulos[p.id] ?? ''}
                      disabled={!marcados.has(p.id)}
                      onChange={(e) => setRotulos((r) => ({ ...r, [p.id]: e.target.value }))}
                      placeholder="Ex.: Pequeno"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Cartao>
  );
}
