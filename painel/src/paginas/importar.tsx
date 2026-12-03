import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { readSheet } from 'read-excel-file/browser';

import { useAvisar } from '../componentes/avisos';
import { Abas, Botao, CabecalhoPagina, Caixa, Campo, Cartao, Etiqueta, Kpi, Miniatura, Selecao, Vazio } from '../componentes/ui';
import { buscarTodos } from '../lib/buscar-todos';
import { useCatalogos, useCategorias } from '../lib/dados';
import { mensagemErro } from '../lib/erros';
import { numero, reais } from '../lib/formato';
import { chaveNome, lerPlanilhaProdutos, siglaSku, type ProdutoPlanilha } from '../lib/planilha';
import { supabase } from '../lib/supabase';

type ProdutoBanco = {
  id: string;
  sku: string;
  nome: string;
  preco: number;
  embalagem: number;
  imagem_principal: string | null;
  ativo: boolean;
  categoria_id: string | null;
  catalogo_id: string | null;
};

type Mudanca = { campo: string; antes: string; depois: string };

type Analisado = ProdutoPlanilha & {
  situacao: 'novo' | 'alterado' | 'igual' | 'invalido';
  existente?: ProdutoBanco;
  mudancas: Mudanca[];
  santosDesconhecidos: string[];
  categoriaSugerida: string | null;
  // Id da categoria/catálogo da planilha quando já existe no app (senão o
  // nome vai em `categoria`/`catalogo` e é criado na importação).
  categoriaId: string | null;
  catalogoId: string | null;
};

type Analise = {
  arquivo: string;
  linhasLidas: number;
  linhasIgnoradas: number;
  itens: Analisado[];
  ausentes: ProdutoBanco[];
  temCategoria: boolean;
  temCatalogo: boolean;
  categoriasNovas: string[];
  catalogosNovos: string[];
};

type Aba = 'novo' | 'alterado' | 'igual' | 'avisos' | 'ausentes';

const LOTE = 150;

export function PaginaImportar() {
  const entrada = useRef<HTMLInputElement>(null);
  const [sobre, setSobre] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [analise, setAnalise] = useState<Analise | null>(null);
  const [aba, setAba] = useState<Aba>('novo');
  const [criarNovos, setCriarNovos] = useState(true);
  const [atualizar, setAtualizar] = useState(true);
  const [atualizarFotos, setAtualizarFotos] = useState(true);
  const [desativarAusentes, setDesativarAusentes] = useState(false);
  const [usarSugestao, setUsarSugestao] = useState(true);
  const [criarClassificacao, setCriarClassificacao] = useState(true);
  const [atualizarClassificacao, setAtualizarClassificacao] = useState(true);
  const [categoriaPadrao, setCategoriaPadrao] = useState('');
  const [catalogo, setCatalogo] = useState('');
  const [progresso, setProgresso] = useState<number | null>(null);
  const [resultado, setResultado] = useState<{ criados: number; atualizados: number; santos: number; variacoes: number; desativados: number } | null>(null);
  const { data: categorias } = useCategorias();
  const { data: catalogos } = useCatalogos();
  const avisar = useAvisar();
  const queryClient = useQueryClient();

  const nomeCategoria = useMemo(() => new Map((categorias ?? []).map((c) => [c.id, c.nome])), [categorias]);

  async function ler(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro(null);
    setAnalise(null);
    setResultado(null);
    setLendo(true);
    try {
      if (!/\.xlsx$/i.test(arquivo.name)) throw new Error('Envie a planilha em .xlsx (no Excel: Arquivo → Salvar como → Pasta de Trabalho do Excel).');
      const linhas = (await readSheet(arquivo)) as unknown[][];
      const leitura = lerPlanilhaProdutos(linhas);
      if (leitura.produtos.length === 0) throw new Error('Nenhum produto encontrado na planilha.');

      const [banco, vinculos, santos, listaCategorias, listaCatalogos, variacoesBanco] = await Promise.all([
        buscarTodos<ProdutoBanco>((de, ate) =>
          supabase.from('produtos').select('id, sku, nome, preco, embalagem, imagem_principal, ativo, categoria_id, catalogo_id').order('sku').range(de, ate),
        ),
        buscarTodos<{ produto_id: string; foto_url: string | null; santos: { codigo: string | null } | null }>((de, ate) =>
          supabase.from('produto_santos').select('produto_id, foto_url, santos ( codigo )').order('produto_id').order('santo_id').range(de, ate),
        ),
        supabase.from('santos').select('codigo'),
        supabase.from('categorias').select('id, nome'),
        supabase.from('catalogos').select('id, nome'),
        buscarTodos<{ produto_id: string; rotulo: string; preco: number; embalagem: number; ativo: boolean }>((de, ate) =>
          supabase.from('produto_variacoes').select('produto_id, rotulo, preco, embalagem, ativo').order('produto_id').order('rotulo').range(de, ate),
        ),
      ]);
      if (santos.error) throw santos.error;
      if (listaCategorias.error) throw listaCategorias.error;
      if (listaCatalogos.error) throw listaCatalogos.error;
      const idCategoria = new Map(listaCategorias.data.map((c) => [chaveNome(c.nome), c.id]));
      const idCatalogo = new Map(listaCatalogos.data.map((c) => [chaveNome(c.nome), c.id]));
      const nomeCategoriaAtual = new Map(listaCategorias.data.map((c) => [c.id, c.nome]));
      const nomeCatalogoAtual = new Map(listaCatalogos.data.map((c) => [c.id, c.nome]));
      const codigosValidos = new Set(santos.data.map((s) => s.codigo));
      const porSku = new Map(banco.map((p) => [p.sku, p]));
      const variacoesDoProduto = new Map<string, Map<string, { preco: number; embalagem: number; ativo: boolean }>>();
      for (const v of variacoesBanco) {
        const m = variacoesDoProduto.get(v.produto_id) ?? new Map();
        m.set(v.rotulo, { preco: Number(v.preco), embalagem: v.embalagem, ativo: v.ativo });
        variacoesDoProduto.set(v.produto_id, m);
      }
      const santosDoProduto = new Map<string, Map<string, string | null>>();
      for (const v of vinculos) {
        if (!v.santos?.codigo) continue;
        const m = santosDoProduto.get(v.produto_id) ?? new Map();
        m.set(v.santos.codigo, v.foto_url);
        santosDoProduto.set(v.produto_id, m);
      }

      // Categoria mais comum entre os produtos já cadastrados com a mesma sigla.
      const categoriasPorSigla = new Map<string, Map<string, number>>();
      for (const p of banco) {
        if (!p.categoria_id) continue;
        const m = categoriasPorSigla.get(siglaSku(p.sku)) ?? new Map<string, number>();
        m.set(p.categoria_id, (m.get(p.categoria_id) ?? 0) + 1);
        categoriasPorSigla.set(siglaSku(p.sku), m);
      }
      const sugerir = (sku: string) => {
        const m = categoriasPorSigla.get(siglaSku(sku));
        return m ? [...m.entries()].sort((a, b) => b[1] - a[1])[0][0] : null;
      };

      const skusPlanilha = new Set(leitura.produtos.map((p) => p.sku));
      const itens: Analisado[] = leitura.produtos.map((p) => {
        const santosDesconhecidos = p.santos.filter((s) => !codigosValidos.has(s.codigo)).map((s) => s.codigo);
        const categoriaId = p.categoria ? (idCategoria.get(chaveNome(p.categoria)) ?? null) : null;
        const catalogoId = p.catalogo ? (idCatalogo.get(chaveNome(p.catalogo)) ?? null) : null;
        const base = { ...p, santos: p.santos.filter((s) => codigosValidos.has(s.codigo)), santosDesconhecidos, mudancas: [] as Mudanca[], categoriaId, catalogoId };
        if (!p.nome || p.preco === null) return { ...base, situacao: 'invalido', categoriaSugerida: null };
        const existente = porSku.get(p.sku);
        if (!existente) return { ...base, situacao: 'novo', categoriaSugerida: sugerir(p.sku) };

        const mudancas: Mudanca[] = [];
        if (existente.nome.trim() !== p.nome) mudancas.push({ campo: 'Nome', antes: existente.nome, depois: p.nome });
        if (Math.abs(Number(existente.preco) - p.preco) > 0.004) mudancas.push({ campo: 'Preço', antes: reais(existente.preco), depois: reais(p.preco) });
        if (existente.embalagem !== p.embalagem) mudancas.push({ campo: 'Embalagem', antes: `${existente.embalagem} un.`, depois: `${p.embalagem} un.` });
        if (p.imagem && p.imagem !== existente.imagem_principal) mudancas.push({ campo: 'Foto', antes: existente.imagem_principal ? 'outra foto' : 'sem foto', depois: 'foto da planilha' });
        if (p.categoria && categoriaId !== existente.categoria_id) mudancas.push({ campo: 'Categoria', antes: existente.categoria_id ? (nomeCategoriaAtual.get(existente.categoria_id) ?? '—') : 'sem categoria', depois: p.categoria });
        if (p.catalogo && catalogoId !== existente.catalogo_id) mudancas.push({ campo: 'Catálogo', antes: existente.catalogo_id ? (nomeCatalogoAtual.get(existente.catalogo_id) ?? '—') : 'sem catálogo', depois: p.catalogo });
        const atuais = santosDoProduto.get(existente.id) ?? new Map<string, string | null>();
        const novosSantos = base.santos.filter((s) => !atuais.has(s.codigo));
        const fotosSanto = base.santos.filter((s) => atuais.has(s.codigo) && s.foto && s.foto !== atuais.get(s.codigo));
        if (novosSantos.length) mudancas.push({ campo: 'Santos', antes: `${atuais.size}`, depois: `+${novosSantos.map((s) => s.codigo).join(', ')}` });
        if (fotosSanto.length) mudancas.push({ campo: 'Fotos de santo', antes: '', depois: `${fotosSanto.length} atualizada(s)` });
        if (p.variacoes.length) {
          const atuaisVar = variacoesDoProduto.get(existente.id) ?? new Map<string, { preco: number; embalagem: number; ativo: boolean }>();
          const novas = p.variacoes.filter((v) => !atuaisVar.has(v.rotulo));
          const alteradas = p.variacoes.filter((v) => {
            const a = atuaisVar.get(v.rotulo);
            return a && (Math.abs(a.preco - v.preco) > 0.004 || a.embalagem !== v.embalagem || !a.ativo);
          });
          if (novas.length || alteradas.length) {
            mudancas.push({ campo: 'Variações', antes: `${atuaisVar.size}`, depois: `${p.variacoes.map((v) => v.rotulo).join(' / ')}${novas.length ? ` (${novas.length} nova(s))` : ''}${alteradas.length ? ` (${alteradas.length} com preço/mínimo novo)` : ''}` });
          }
        }
        return { ...base, situacao: mudancas.length ? 'alterado' : 'igual', existente, mudancas, categoriaSugerida: null };
      });

      const nomesNovos = (pegar: (p: Analisado) => string | null, existentes: Map<string, string>) => {
        const achados = new Map<string, string>();
        for (const i of itens) {
          const n = pegar(i);
          if (n && !existentes.has(chaveNome(n)) && !achados.has(chaveNome(n))) achados.set(chaveNome(n), n);
        }
        return [...achados.values()];
      };
      setAnalise({
        arquivo: arquivo.name,
        temCategoria: leitura.temCategoria,
        temCatalogo: leitura.temCatalogo,
        categoriasNovas: nomesNovos((i) => i.categoria, idCategoria),
        catalogosNovos: nomesNovos((i) => i.catalogo, idCatalogo),
        linhasLidas: leitura.linhasLidas,
        linhasIgnoradas: leitura.linhasIgnoradas,
        itens,
        ausentes: banco.filter((p) => p.ativo && !skusPlanilha.has(p.sku)),
      });
      setAba(itens.some((i) => i.situacao === 'novo') ? 'novo' : 'alterado');
      if (!categoriaPadrao) setCategoriaPadrao(categorias?.find((c) => c.nome === 'Outros')?.id ?? categorias?.[0]?.id ?? '');
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setLendo(false);
    }
  }

  const grupos = useMemo(() => {
    const itens = analise?.itens ?? [];
    return {
      novo: itens.filter((i) => i.situacao === 'novo'),
      alterado: itens.filter((i) => i.situacao === 'alterado'),
      igual: itens.filter((i) => i.situacao === 'igual'),
      avisos: itens.filter((i) => i.situacao === 'invalido' || i.avisos.length > 0 || i.santosDesconhecidos.length > 0),
    };
  }, [analise]);

  const aEnviar = (criarNovos ? grupos.novo.length : 0) + (atualizar ? grupos.alterado.length : 0);
  const aDesativar = desativarAusentes ? (analise?.ausentes.length ?? 0) : 0;

  async function importar() {
    if (!analise) return;
    if (criarNovos && grupos.novo.length && !categoriaPadrao && !analise.temCategoria) {
      avisar('Escolha a categoria padrão dos produtos novos', 'erro');
      return;
    }
    const resumo = [
      criarNovos && grupos.novo.length ? `criar ${grupos.novo.length} produto(s)` : '',
      atualizar && grupos.alterado.length ? `atualizar ${grupos.alterado.length}` : '',
      aDesativar ? `desativar ${aDesativar} que não estão na planilha` : '',
    ].filter(Boolean);
    if (!resumo.length || !confirm(`Confirma: ${resumo.join(', ')}?\n\nAs mudanças aparecem no app na hora.`)) return;

    const lista = [...(criarNovos ? grupos.novo : []), ...(atualizar ? grupos.alterado : [])];
    const total = { criados: 0, atualizados: 0, santos: 0, variacoes: 0, desativados: 0 };
    const passos = Math.ceil(lista.length / LOTE) + Math.ceil(aDesativar / 200);
    let feitos = 0;
    setProgresso(0);
    try {
      // Categorias e catálogos da planilha que ainda não existem no app.
      const criarNomes = async (tabela: 'categorias' | 'catalogos', nomes: string[]) => {
        const mapa = new Map<string, string>();
        if (!criarClassificacao || !nomes.length) return mapa;
        const { data: ordens, error: erroOrdem } = await supabase.from(tabela).select('ordem').order('ordem', { ascending: false }).limit(1);
        if (erroOrdem) throw erroOrdem;
        let ordem = ordens?.[0]?.ordem ?? 0;
        for (const nome of nomes) {
          const { data: criado, error } = await supabase.from(tabela).insert({ nome, ordem: ++ordem }).select('id').single();
          if (error) throw error;
          mapa.set(chaveNome(nome), criado.id);
        }
        return mapa;
      };
      const categoriasCriadas = await criarNomes('categorias', analise.categoriasNovas);
      const catalogosCriados = await criarNomes('catalogos', analise.catalogosNovos);
      queryClient.invalidateQueries({ queryKey: ['categorias'] });
      queryClient.invalidateQueries({ queryKey: ['catalogos'] });

      const itens = lista.map((p) => {
        const novoProduto = p.situacao === 'novo';
        const usarPlanilha = novoProduto || atualizarClassificacao;
        const categoriaPlanilha = usarPlanilha && p.categoria ? (p.categoriaId ?? categoriasCriadas.get(chaveNome(p.categoria)) ?? null) : null;
        const catalogoPlanilha = usarPlanilha && p.catalogo ? (p.catalogoId ?? catalogosCriados.get(chaveNome(p.catalogo)) ?? null) : null;
        return {
          sku: p.sku,
          nome: p.nome,
          preco: p.preco,
          embalagem: p.embalagem,
          imagem: p.situacao === 'alterado' && !atualizarFotos ? '' : (p.imagem ?? ''),
          categoria_id: categoriaPlanilha ?? (novoProduto && usarSugestao ? p.categoriaSugerida : null),
          catalogo_id: catalogoPlanilha,
          santos: p.santos.map((s) => ({ codigo: s.codigo, foto: p.situacao === 'alterado' && !atualizarFotos ? null : s.foto })),
          variacoes: p.variacoes.map((v) => ({ sku: v.sku, rotulo: v.rotulo, preco: v.preco, embalagem: v.embalagem, imagem: p.situacao === 'alterado' && !atualizarFotos ? '' : (v.imagem ?? '') })),
        };
      });
      for (let i = 0; i < itens.length; i += LOTE) {
        const { data, error } = await supabase.rpc('importar_produtos_lote', {
          p_itens: itens.slice(i, i + LOTE),
          p_categoria_id: categoriaPadrao || undefined,
          p_catalogo_id: catalogo || undefined,
        });
        if (error) throw error;
        const r = data as { criados: number; atualizados: number; santos: number; variacoes?: number };
        total.criados += r.criados;
        total.atualizados += r.atualizados;
        total.santos += r.santos;
        total.variacoes += r.variacoes ?? 0;
        setProgresso(++feitos / passos);
      }
      if (aDesativar) {
        const ids = analise.ausentes.map((p) => p.id);
        for (let i = 0; i < ids.length; i += 200) {
          const { error } = await supabase.from('produtos').update({ ativo: false }).in('id', ids.slice(i, i + 200));
          if (error) throw error;
          total.desativados += ids.slice(i, i + 200).length;
          setProgresso(++feitos / passos);
        }
      }
      setResultado(total);
      setAnalise(null);
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      avisar('Importação concluída', 'sucesso');
    } catch (e) {
      avisar(`Parou no meio: ${mensagemErro(e)}. O que já foi enviado ficou salvo; pode importar de novo que ele continua.`, 'erro');
      setResultado(total);
    } finally {
      setProgresso(null);
    }
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Importar planilha de produtos"
        descricao="Use a mesma planilha de hoje (ID, NAME, PRICE, PACKAGE SIZE, GROUPING KEY, Image 1...). Antes de gravar, o painel mostra tudo o que vai mudar."
      />

      {resultado ? (
        <div className="caixa-sucesso" style={{ marginBottom: 16 }}>
          ✅ {numero(resultado.criados)} produto(s) criados, {numero(resultado.atualizados)} atualizados, {numero(resultado.santos)} santos vinculados{resultado.variacoes ? `, ${numero(resultado.variacoes)} variações gravadas` : ''}
          {resultado.desativados ? `, ${numero(resultado.desativados)} desativados` : ''}. <Link to="/produtos">Ver produtos →</Link>
        </div>
      ) : null}

      {!analise ? (
        <div
          className={`zona-arquivo ${sobre ? 'sobre' : ''}`}
          onClick={() => entrada.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setSobre(true);
          }}
          onDragLeave={() => setSobre(false)}
          onDrop={(e) => {
            e.preventDefault();
            setSobre(false);
            ler(e.dataTransfer.files[0]);
          }}>
          <div className="icone">{lendo ? <span className="girando" style={{ display: 'inline-block', width: 28, height: 28 }} /> : '📄'}</div>
          <h2 style={{ marginTop: 8 }}>{lendo ? 'Lendo a planilha e comparando com o app...' : 'Arraste a planilha .xlsx aqui ou clique pra escolher'}</h2>
          <p className="texto-2" style={{ marginTop: 6 }}>
            Nada é gravado agora: primeiro você confere o que é novo, o que muda e o que fica igual.
          </p>
          <input ref={entrada} type="file" accept=".xlsx" hidden onChange={(e) => ler(e.target.files?.[0])} />
        </div>
      ) : null}
      {erro ? (
        <div className="caixa-erro" style={{ marginTop: 12 }}>
          {erro}
        </div>
      ) : null}

      {analise ? (
        <div className="pilha g">
          <div className="grade grade-kpi">
            <Kpi rotulo="Produtos na planilha" valor={numero(analise.itens.length)} detalhe={`${numero(analise.linhasLidas)} linhas (variações)`} destaque />
            <Kpi rotulo="Novos" valor={numero(grupos.novo.length)} detalhe="não existem no app" />
            <Kpi rotulo="Com mudança" valor={numero(grupos.alterado.length)} detalhe="preço, nome, foto ou santos" />
            <Kpi rotulo="Iguais" valor={numero(grupos.igual.length)} detalhe="nada a fazer" />
            <Kpi rotulo="No app, fora da planilha" valor={numero(analise.ausentes.length)} detalhe="ativos hoje" />
          </div>

          <Cartao titulo={`O que fazer com "${analise.arquivo}"`}>
            <div className="grade grade-2">
              <div className="pilha">
                <Caixa marcado={criarNovos} aoMudar={setCriarNovos} rotulo={<strong>Cadastrar os {numero(grupos.novo.length)} produtos novos</strong>} />
                {criarNovos && grupos.novo.length ? (
                  <div className="pilha" style={{ paddingLeft: 24 }}>
                    <Caixa
                      marcado={usarSugestao}
                      aoMudar={setUsarSugestao}
                      rotulo="Sugerir a categoria pela sigla do SKU (ex.: CH → mesma categoria dos outros CH)"
                    />
                    <div className="form-grade">
                      <Campo rotulo={usarSugestao ? 'Categoria quando não houver sugestão' : 'Categoria dos novos'}>
                        <Selecao value={categoriaPadrao} onChange={(e) => setCategoriaPadrao(e.target.value)}>
                          <option value="">Escolha...</option>
                          {categorias?.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </Selecao>
                      </Campo>
                      <Campo rotulo="Catálogo dos novos (opcional)">
                        <Selecao value={catalogo} onChange={(e) => setCatalogo(e.target.value)}>
                          <option value="">Nenhum</option>
                          {catalogos?.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </Selecao>
                      </Campo>
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="pilha">
                <Caixa marcado={atualizar} aoMudar={setAtualizar} rotulo={<strong>Atualizar os {numero(grupos.alterado.length)} produtos que mudaram</strong>} />
                {atualizar ? (
                  <div style={{ paddingLeft: 24 }}>
                    <Caixa marcado={atualizarFotos} aoMudar={setAtualizarFotos} rotulo="Trocar as fotos pelas da planilha (desmarque se já arrumou fotos pelo painel)" />
                  </div>
                ) : null}
                <Caixa
                  marcado={desativarAusentes}
                  aoMudar={setDesativarAusentes}
                  rotulo={<strong>Desativar os {numero(analise.ausentes.length)} produtos que não estão na planilha</strong>}
                />
                <p className="texto-3 pequeno" style={{ paddingLeft: 24 }}>
                  Eles saem do app mas continuam cadastrados (dá pra reativar). Preço promocional, descrição, categoria e destaque dos produtos existentes não são alterados.
                </p>
              </div>
            </div>
            {analise.temCategoria || analise.temCatalogo ? (
              <div className="caixa-info pilha" style={{ marginTop: 16, gap: 8 }}>
                <strong>A planilha traz categoria{analise.temCatalogo ? ' e catálogo' : ''} de cada produto.</strong>
                <span>
                  Categorias que não existem no app ({analise.categoriasNovas.length}
                  {analise.categoriasNovas.length ? `: ${analise.categoriasNovas.join(', ')}` : ''}) e catálogos ({analise.catalogosNovos.length}
                  {analise.catalogosNovos.length ? `: ${analise.catalogosNovos.join(', ')}` : ''}).
                </span>
                <Caixa marcado={criarClassificacao} aoMudar={setCriarClassificacao} rotulo="Criar automaticamente as categorias e catálogos que ainda não existem" />
                <Caixa marcado={atualizarClassificacao} aoMudar={setAtualizarClassificacao} rotulo="Também trocar a categoria e o catálogo dos produtos que já existem" />
                <span className="pequeno">Linhas sem categoria/catálogo na planilha usam a sugestão pela sigla ou a categoria escolhida acima.</span>
              </div>
            ) : null}
            <div className="separador" style={{ margin: '16px 0' }} />
            {progresso !== null ? (
              <div className="pilha">
                <div className="progresso">
                  <div style={{ width: `${Math.round(progresso * 100)}%` }} />
                </div>
                <span className="texto-2">Gravando... {Math.round(progresso * 100)}% (não feche esta aba)</span>
              </div>
            ) : (
              <div className="linha">
                <Botao variante="primario" onClick={importar} disabled={aEnviar + aDesativar === 0}>
                  Importar agora ({numero(aEnviar + aDesativar)})
                </Botao>
                <Botao onClick={() => setAnalise(null)}>Escolher outra planilha</Botao>
              </div>
            )}
          </Cartao>

          <section className="cartao">
            <div style={{ padding: '4px 16px 0' }}>
              <Abas<Aba>
                ativa={aba}
                aoMudar={setAba}
                abas={[
                  { chave: 'novo', rotulo: 'Novos', contador: grupos.novo.length },
                  { chave: 'alterado', rotulo: 'Com mudança', contador: grupos.alterado.length },
                  { chave: 'igual', rotulo: 'Iguais', contador: grupos.igual.length },
                  { chave: 'avisos', rotulo: 'Avisos', contador: grupos.avisos.length },
                  { chave: 'ausentes', rotulo: 'Fora da planilha', contador: analise.ausentes.length },
                ]}
              />
            </div>
            {aba === 'ausentes' ? (
              <ListaAusentes itens={analise.ausentes} />
            ) : (
              <ListaAnalise itens={grupos[aba]} aba={aba} nomeCategoria={nomeCategoria} categoriaPadrao={nomeCategoria.get(categoriaPadrao)} usarSugestao={usarSugestao} />
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}

const LIMITE_LISTA = 300;

function ListaAnalise({
  itens,
  aba,
  nomeCategoria,
  categoriaPadrao,
  usarSugestao,
}: {
  itens: Analisado[];
  aba: Exclude<Aba, 'ausentes'>;
  nomeCategoria: Map<string, string>;
  categoriaPadrao?: string;
  usarSugestao: boolean;
}) {
  if (!itens.length) return <Vazio icone="✅" titulo="Nada nesta lista" />;
  return (
    <div className="tabela-caixa">
      <table className="tabela">
        <thead>
          <tr>
            <th>Produto</th>
            <th className="num">Preço</th>
            <th className="num">Emb.</th>
            <th>Santos</th>
            <th>{aba === 'novo' ? 'Categoria' : aba === 'avisos' ? 'Avisos' : 'O que muda'}</th>
          </tr>
        </thead>
        <tbody>
          {itens.slice(0, LIMITE_LISTA).map((p) => (
            <tr key={p.sku}>
              <td>
                <div className="celula-produto">
                  <Miniatura url={p.imagem} />
                  <div>
                    <div className="nome">{p.nome || <em className="texto-3">sem nome</em>}</div>
                    <div className="sub">
                      {p.sku} · linha{p.linhas.length > 1 ? 's' : ''} {p.linhas[0]}
                      {p.linhas.length > 1 ? `–${p.linhas[p.linhas.length - 1]}` : ''}
                    </div>
                  </div>
                </div>
              </td>
              <td className="num">
                {p.preco !== null ? reais(p.preco) : '—'}
                {p.variacoes.length ? (
                  <div className="texto-3 pequeno" title={p.variacoes.map((v) => `${v.rotulo}: ${reais(v.preco)}`).join('\n')}>
                    {p.variacoes.length} opções
                  </div>
                ) : null}
              </td>
              <td className="num">{p.embalagem}</td>
              <td className="pequeno">{p.santos.length ? `${p.santos.length}: ${p.santos.map((s) => s.codigo).join(', ')}` : <span className="fraco">—</span>}</td>
              <td className="pequeno">
                {aba === 'novo' ? (
                  p.categoria ? (
                    <span>
                      <Etiqueta tom="info">{p.categoria}</Etiqueta>
                      {p.catalogo ? <span className="texto-3 pequeno"> · {p.catalogo}</span> : null}
                    </span>
                  ) : usarSugestao && p.categoriaSugerida ? (
                    <Etiqueta tom="info">{nomeCategoria.get(p.categoriaSugerida)} (sugerida)</Etiqueta>
                  ) : (
                    <span>{categoriaPadrao ?? '—'}</span>
                  )
                ) : aba === 'avisos' ? (
                  <div className="pilha" style={{ gap: 2 }}>
                    {p.avisos.map((a) => (
                      <span key={a}>⚠️ {a}</span>
                    ))}
                    {p.santosDesconhecidos.length ? <span>⚠️ Código(s) de santo que não existem no app: {p.santosDesconhecidos.join(', ')}</span> : null}
                  </div>
                ) : p.mudancas.length ? (
                  <div className="pilha" style={{ gap: 2 }}>
                    {p.mudancas.map((m) => (
                      <span key={m.campo}>
                        <strong>{m.campo}:</strong> {m.antes ? <span className="diff-antigo">{m.antes}</span> : null} → <span className="diff-novo">{m.depois}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="fraco">igual ao app</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {itens.length > LIMITE_LISTA ? <div className="paginacao">Mostrando {LIMITE_LISTA} de {numero(itens.length)}.</div> : null}
    </div>
  );
}

function ListaAusentes({ itens }: { itens: ProdutoBanco[] }) {
  if (!itens.length) return <Vazio icone="✅" titulo="Todos os produtos ativos do app estão na planilha" />;
  return (
    <div className="tabela-caixa">
      <table className="tabela">
        <thead>
          <tr>
            <th>Produto</th>
            <th className="num">Preço</th>
          </tr>
        </thead>
        <tbody>
          {itens.slice(0, LIMITE_LISTA).map((p) => (
            <tr key={p.id}>
              <td>
                <div className="celula-produto">
                  <Miniatura url={p.imagem_principal} />
                  <div>
                    <div className="nome">{p.nome}</div>
                    <div className="sub">{p.sku}</div>
                  </div>
                </div>
              </td>
              <td className="num">{reais(p.preco)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
