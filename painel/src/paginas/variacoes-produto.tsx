import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { useAvisar } from '../componentes/avisos';
import { Botao, Cartao, Entrada, Interruptor } from '../componentes/ui';
import { mensagemErro } from '../lib/erros';
import { lerNumero } from '../lib/formato';
import { supabase } from '../lib/supabase';

type Linha = {
  id: string | null;
  sku: string;
  rotulo: string;
  preco: string;
  preco_promocional: string;
  embalagem: string;
  ativo: boolean;
};

const texto = (v: number | null) => (v === null || v === undefined ? '' : String(v).replace('.', ','));

// Opções de tamanho/modelo/cor do produto (Pequeno, Médio, Grande...): cada uma com
// preço e mínimo próprios. O cliente escolhe a opção na tela do produto e no "Comprar".
export function VariacoesProduto({ produtoId }: { produtoId: string }) {
  const avisar = useAvisar();
  const queryClient = useQueryClient();
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [removidos, setRemovidos] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);

  const consulta = useQuery({
    queryKey: ['variacoes-painel', produtoId],
    queryFn: async () => {
      const { data, error } = await supabase.from('produto_variacoes').select('*').eq('produto_id', produtoId).order('ordem');
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!consulta.data) return;
    setLinhas(
      consulta.data.map((v) => ({
        id: v.id,
        sku: v.sku ?? '',
        rotulo: v.rotulo,
        preco: texto(v.preco),
        preco_promocional: texto(v.preco_promocional),
        embalagem: String(v.embalagem),
        ativo: v.ativo,
      })),
    );
    setRemovidos([]);
  }, [consulta.data]);

  const mudar = (i: number, campos: Partial<Linha>) => setLinhas((l) => l.map((x, k) => (k === i ? { ...x, ...campos } : x)));

  async function salvar() {
    const nomes = new Set<string>();
    for (const l of linhas) {
      if (!l.rotulo.trim()) return avisar('Toda opção precisa de um nome (ex.: Pequeno).', 'erro');
      if (nomes.has(l.rotulo.trim().toLowerCase())) return avisar(`A opção "${l.rotulo}" está repetida.`, 'erro');
      nomes.add(l.rotulo.trim().toLowerCase());
      if (lerNumero(l.preco) === null) return avisar(`Informe o preço da opção "${l.rotulo}".`, 'erro');
      const emb = Number(l.embalagem);
      if (!Number.isInteger(emb) || emb < 1) return avisar(`O mínimo da opção "${l.rotulo}" precisa ser um número inteiro (1 ou mais).`, 'erro');
    }
    setSalvando(true);
    try {
      if (removidos.length) {
        const { error } = await supabase.from('produto_variacoes').delete().in('id', removidos);
        if (error) throw error;
      }
      for (const [ordem, l] of linhas.entries()) {
        const dados = {
          produto_id: produtoId,
          sku: l.sku.trim() || null,
          rotulo: l.rotulo.trim(),
          preco: lerNumero(l.preco) as number,
          preco_promocional: lerNumero(l.preco_promocional),
          embalagem: Number(l.embalagem),
          ativo: l.ativo,
          ordem,
        };
        const { error } = l.id ? await supabase.from('produto_variacoes').update(dados).eq('id', l.id) : await supabase.from('produto_variacoes').insert(dados);
        if (error) throw error;
      }
      avisar('Opções salvas', 'sucesso');
      queryClient.invalidateQueries({ queryKey: ['variacoes-painel', produtoId] });
      queryClient.invalidateQueries({ queryKey: ['produto', produtoId] });
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
    } catch (e) {
      avisar(mensagemErro(e), 'erro');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Cartao
      titulo={
        <div style={{ flex: 1 }}>
          <h2>Opções de tamanho / modelo</h2>
          <p className="texto-2 pequeno">
            Com 2 ou mais opções, o app mostra botões (ex.: Pequeno, Médio, Grande), cada um com seu preço e mínimo. O preço do produto na vitrine passa a ser “a partir de” o da opção mais barata.
          </p>
        </div>
      }
      acoes={
        <Botao pequeno onClick={() => setLinhas((l) => [...l, { id: null, sku: '', rotulo: '', preco: '', preco_promocional: '', embalagem: '1', ativo: true }])}>
          + Adicionar opção
        </Botao>
      }>
      <div className="pilha">
        {linhas.length === 0 ? <p className="texto-3">Sem opções: o produto é vendido de um jeito só.</p> : null}
        {linhas.map((l, i) => (
          <div key={l.id ?? `nova-${i}`} className="linha" style={{ alignItems: 'flex-end', flexWrap: 'wrap', gap: 8 }}>
            <label className="campo" style={{ flex: '2 1 150px' }}>
              <span>Opção</span>
              <Entrada value={l.rotulo} onChange={(e) => mudar(i, { rotulo: e.target.value })} placeholder="Ex.: Médio" />
            </label>
            <label className="campo" style={{ flex: '1 1 110px' }}>
              <span>Código</span>
              <Entrada value={l.sku} onChange={(e) => mudar(i, { sku: e.target.value })} placeholder="AD.050-4" />
            </label>
            <label className="campo" style={{ flex: '1 1 100px' }}>
              <span>Preço</span>
              <Entrada prefixo="R$" inputMode="decimal" value={l.preco} onChange={(e) => mudar(i, { preco: e.target.value })} />
            </label>
            <label className="campo" style={{ flex: '1 1 100px' }}>
              <span>Promocional</span>
              <Entrada prefixo="R$" inputMode="decimal" value={l.preco_promocional} onChange={(e) => mudar(i, { preco_promocional: e.target.value })} placeholder="—" />
            </label>
            <label className="campo" style={{ flex: '0 1 80px' }}>
              <span>Mínimo</span>
              <Entrada type="number" min={1} value={l.embalagem} onChange={(e) => mudar(i, { embalagem: e.target.value })} />
            </label>
            <Interruptor marcado={l.ativo} aoMudar={(v) => mudar(i, { ativo: v })} rotulo="Ativa" />
            <Botao
              pequeno
              variante="perigo"
              onClick={() => {
                if (l.id) setRemovidos((r) => [...r, l.id as string]);
                setLinhas((x) => x.filter((_, k) => k !== i));
              }}>
              Remover
            </Botao>
          </div>
        ))}
        <div>
          <Botao variante="primario" carregando={salvando} onClick={salvar}>
            Salvar opções
          </Botao>
        </div>
      </div>
    </Cartao>
  );
}
