import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { useAvisar } from '../componentes/avisos';
import { Tabela } from '../componentes/tabela';
import { Abas, Botao, CabecalhoPagina, Campo, CaixaErro, Carregando, Cartao, Entrada, Modal, Selecao, Vazio } from '../componentes/ui';
import { baixarCsv } from '../lib/csv';
import { estaOnline } from '../lib/dados';
import { mensagemErro } from '../lib/erros';
import { cnpj, data, lerNumero, linkWhatsApp, numero, reais, relativo, telefone } from '../lib/formato';
import { useSessao } from '../lib/sessao';
import { supabase } from '../lib/supabase';
import { useVendedoras } from '../lib/vendedoras';
import { chamarAdminUsuarios, useEmails } from '../lib/usuarios';

type Aba = 'pendentes' | 'aprovados' | 'todos';

export type ClienteLinha = {
  id: string;
  nome: string;
  razao_social: string | null;
  cnpj: string | null;
  telefone: string | null;
  cidade: string | null;
  uf: string | null;
  codigo: string | null;
  aprovado: boolean;
  cadastrado_em: string;
  ultimo_acesso: string | null;
  limite_credito: number | null;
  versao_app: string;
  sistema: string | null;
  vendedora_id: string | null;
  pedidos: number;
  total_gasto: number;
  ticket_medio: number;
  ultima_compra: string | null;
};

// Junta o cadastro (perfis) com os números de compra (relatorio_clientes).
export function useClientes() {
  return useQuery({
    queryKey: ['clientes-painel'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const [metricas, perfis] = await Promise.all([
        supabase.rpc('relatorio_clientes'),
        supabase.from('perfis').select('id, cnpj, limite_credito, versao_app, sistema, vendedora_id').eq('tipo', 'cliente'),
      ]);
      if (metricas.error) throw metricas.error;
      if (perfis.error) throw perfis.error;
      const extra = new Map(perfis.data.map((p) => [p.id, p]));
      return metricas.data.map(
        (m): ClienteLinha => ({
          id: m.cliente_id,
          nome: m.nome,
          razao_social: m.razao_social,
          cnpj: extra.get(m.cliente_id)?.cnpj ?? null,
          telefone: m.telefone,
          cidade: m.cidade,
          uf: m.uf,
          codigo: m.codigo,
          aprovado: m.aprovado,
          cadastrado_em: m.cadastrado_em,
          ultimo_acesso: m.ultimo_acesso,
          limite_credito: extra.get(m.cliente_id)?.limite_credito ?? null,
          versao_app: extra.get(m.cliente_id)?.versao_app ?? '2.0',
          sistema: extra.get(m.cliente_id)?.sistema ?? null,
          vendedora_id: extra.get(m.cliente_id)?.vendedora_id ?? null,
          pedidos: Number(m.pedidos),
          total_gasto: Number(m.total_gasto),
          ticket_medio: Number(m.ticket_medio),
          ultima_compra: m.ultima_compra,
        }),
      );
    },
  });
}


// Sistema do celular de cada cliente, pelo aparelho que registrou as notificações.
// Quem nunca aceitou notificações ainda não aparece (fica "—").
export function useSistemas() {
  return useQuery({
    queryKey: ['sistemas-clientes'],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from('dispositivos_push').select('usuario_id, plataforma, ativo');
      if (error) throw error;
      const porUsuario = new Map<string, { ativos: Set<string>; todos: Set<string> }>();
      for (const d of data) {
        const item = porUsuario.get(d.usuario_id) ?? { ativos: new Set<string>(), todos: new Set<string>() };
        item.todos.add(d.plataforma);
        if (d.ativo) item.ativos.add(d.plataforma);
        porUsuario.set(d.usuario_id, item);
      }
      const rotulo = (p: string) => (p === 'ios' ? 'iOS' : p === 'android' ? 'Android' : p);
      const mapa: Record<string, string> = {};
      for (const [id, v] of porUsuario) {
        const plataformas = [...(v.ativos.size ? v.ativos : v.todos)].sort();
        mapa[id] = plataformas.map(rotulo).join(' + ');
      }
      return mapa;
    },
  });
}

export function PaginaClientes() {
  const [params, setParams] = useSearchParams();
  const aba = (params.get('aba') as Aba) || 'aprovados';
  const [busca, setBusca] = useState('');
  const [aprovando, setAprovando] = useState<ClienteLinha | null>(null);
  const [criando, setCriando] = useState(false);
  const consulta = useClientes();
  const navegar = useNavigate();
  const { perfil } = useSessao();
  // Vendedora só consulta os clientes dela: sem criar, aprovar nem ver a coluna de vendedora.
  const somenteLeitura = perfil?.tipo === 'vendedora';
  const vendedoras = useVendedoras().data ?? [];
  const nomeVendedora = (id: string | null) => vendedoras.find((v) => v.id === id)?.nome ?? '';
  const [filtroVendedora, setFiltroVendedora] = useState('');

  const todos = consulta.data ?? [];
  const emails = useEmails(todos.map((c) => c.id)).data ?? {};
  const detectados = useSistemas().data ?? {};
  // O que você marcou na ficha do cliente vale mais do que o detectado pelas notificações.
  const sistemas: Record<string, string> = { ...detectados };
  for (const c of todos) if (c.sistema) sistemas[c.id] = c.sistema === 'ios' ? 'iOS' : 'Android';
  const pendentes = todos.filter((c) => !c.aprovado);
  const aprovados = todos.filter((c) => c.aprovado);
  const termo = busca
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  const linhas = useMemo(() => {
    let base = aba === 'pendentes' ? pendentes : aba === 'aprovados' ? aprovados : todos;
    if (filtroVendedora === 'sem') base = base.filter((c) => !c.vendedora_id);
    else if (filtroVendedora) base = base.filter((c) => c.vendedora_id === filtroVendedora);
    if (!termo) return base;
    return base.filter((c) =>
      [c.nome, c.razao_social, c.cnpj, c.telefone, c.cidade, c.codigo, emails[c.id], nomeVendedora(c.vendedora_id)]
        .join(' ')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .includes(termo),
    );
  }, [aba, pendentes, aprovados, todos, termo, emails, filtroVendedora, vendedoras]); // eslint-disable-line react-hooks/exhaustive-deps

  function exportar() {
    baixarCsv(
      'clientes-raio-de-luz',
      [
        { titulo: 'Código', valor: (c) => c.codigo },
        { titulo: 'Razão social', valor: (c) => c.razao_social },
        { titulo: 'Nome', valor: (c) => c.nome },
        { titulo: 'E-mail', valor: (c) => emails[c.id] },
        { titulo: 'CNPJ', valor: (c) => cnpj(c.cnpj) },
        { titulo: 'WhatsApp', valor: (c) => telefone(c.telefone) },
        { titulo: 'Cidade', valor: (c) => c.cidade },
        { titulo: 'UF', valor: (c) => c.uf },
        { titulo: 'Aprovado', valor: (c) => c.aprovado },
        { titulo: 'Cadastro', valor: (c) => data(c.cadastrado_em) },
        { titulo: 'Último acesso', valor: (c) => data(c.ultimo_acesso) },
        { titulo: 'S.O', valor: (c) => sistemas[c.id] },
        { titulo: 'Vendedora', valor: (c) => nomeVendedora(c.vendedora_id) },
        { titulo: 'Pedidos', valor: (c) => c.pedidos },
        { titulo: 'Total comprado', valor: (c) => c.total_gasto },
        { titulo: 'Ticket médio', valor: (c) => c.ticket_medio },
        { titulo: 'Última compra', valor: (c) => data(c.ultima_compra) },
        { titulo: 'Limite de crédito', valor: (c) => c.limite_credito },
      ],
      linhas,
    );
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Clientes"
        descricao={somenteLeitura ? 'Seus clientes: veja quanto cada loja compra e fale com ela pelo WhatsApp.' : 'Aprove cadastros novos, veja quanto cada loja compra e fale com ela pelo WhatsApp.'}
        acoes={
          <>
            {somenteLeitura ? null : (
              <Botao variante="primario" onClick={() => setCriando(true)}>
                + Novo cliente
              </Botao>
            )}
            <Botao onClick={exportar}>⬇ Exportar CSV</Botao>
          </>
        }
      />
      <Abas<Aba>
        ativa={aba}
        aoMudar={(a) => setParams({ aba: a }, { replace: true })}
        abas={[
          { chave: 'pendentes', rotulo: 'Esperando aprovação', contador: pendentes.length },
          { chave: 'aprovados', rotulo: 'Aprovados', contador: aprovados.length },
          { chave: 'todos', rotulo: 'Todos', contador: todos.length },
        ]}
      />
      <div className="filtros">
        <label className="campo busca">
          <span>Buscar</span>
          <Entrada placeholder="Razão social, nome, e-mail, CNPJ, telefone, cidade ou código" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        {somenteLeitura ? null : (
          <label className="campo">
            <span>Vendedora</span>
            <Selecao value={filtroVendedora} onChange={(e) => setFiltroVendedora(e.target.value)}>
              <option value="">Todas</option>
              <option value="sem">Sem vendedora</option>
              {vendedoras.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome}
                </option>
              ))}
            </Selecao>
          </label>
        )}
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
            chaveLinha={(c) => c.id}
            aoClicar={(c) => navegar(`/clientes/${c.id}`)}
            ordemInicial={aba === 'pendentes' ? { chave: 'cadastro', desc: true } : { chave: 'total', desc: true }}
            vazio={<Vazio icone="👥" titulo={aba === 'pendentes' ? 'Nenhum cadastro esperando aprovação' : 'Nenhum cliente encontrado'} />}
            colunas={[
              {
                chave: 'cliente',
                titulo: 'Cliente',
                ordenar: (c) => c.razao_social || c.nome,
                celula: (c) => (
                  <div>
                    <div className="forte truncar">
                      {estaOnline(c.ultimo_acesso) ? <span className="ponto-online" title="Online agora" /> : null}
                      {c.razao_social || c.nome}
                    </div>
                    <div className="texto-3 pequeno">
                      {c.razao_social ? c.nome : ''}
                      {c.codigo ? ` · cód. ${c.codigo}` : ''}
                    </div>
                  </div>
                ),
              },
              { chave: 'email', titulo: 'E-mail', ordenar: (c) => emails[c.id], celula: (c) => <span className="truncar">{emails[c.id] ?? '—'}</span> },
              { chave: 'cnpj', titulo: 'CNPJ', celula: (c) => <span className="sem-quebra">{cnpj(c.cnpj)}</span> },
              { chave: 'cidade', titulo: 'Cidade', ordenar: (c) => c.cidade, celula: (c) => [c.cidade, c.uf].filter(Boolean).join('/') || '—' },
              { chave: 'cadastro', titulo: 'Cadastro', ordenar: (c) => c.cadastrado_em, celula: (c) => data(c.cadastrado_em) },
              { chave: 'acesso', titulo: 'Último acesso', ordenar: (c) => c.ultimo_acesso, celula: (c) => <span className="sem-quebra">{estaOnline(c.ultimo_acesso) ? <strong style={{ color: 'var(--sucesso)' }}>online agora</strong> : relativo(c.ultimo_acesso)}</span> },
              { chave: 'so', titulo: 'S.O', ordenar: (c) => sistemas[c.id], celula: (c) => <span className="sem-quebra">{sistemas[c.id] ?? '—'}</span> },
              ...(somenteLeitura ? [] : [{ chave: 'vendedora', titulo: 'Vendedora', ordenar: (c: ClienteLinha) => nomeVendedora(c.vendedora_id), celula: (c: ClienteLinha) => <span className="truncar">{nomeVendedora(c.vendedora_id) || '—'}</span> }]),
              { chave: 'pedidos', titulo: 'Pedidos', classe: 'num', ordenar: (c) => c.pedidos, celula: (c) => numero(c.pedidos) },
              { chave: 'total', titulo: 'Total comprado', classe: 'num', ordenar: (c) => c.total_gasto, celula: (c) => reais(c.total_gasto) },
              {
                chave: 'acoes',
                titulo: '',
                classe: 'estreito',
                celula: (c) => {
                  const wa = linkWhatsApp(c.telefone);
                  return (
                    <div className="linha" style={{ flexWrap: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                      {!c.aprovado && !somenteLeitura ? (
                        <Botao pequeno variante="dourado" onClick={() => setAprovando(c)}>
                          Aprovar
                        </Botao>
                      ) : null}
                      {wa ? (
                        <a className="botao whatsapp pequeno" href={wa} target="_blank" rel="noreferrer" title="Abrir WhatsApp">
                          WhatsApp
                        </a>
                      ) : null}
                    </div>
                  );
                },
              },
            ]}
          />
        )}
      </Cartao>
      {aprovando ? <ModalAprovar cliente={aprovando} aoFechar={() => setAprovando(null)} /> : null}
      {criando ? <ModalNovoCliente aoFechar={() => setCriando(false)} /> : null}
    </>
  );
}

function ModalNovoCliente({ aoFechar }: { aoFechar: () => void }) {
  const [f, setF] = useState({ nome: '', email: '', senha: '', cnpj: '', razao_social: '', telefone: '', cidade: '', uf: '' });
  const [aprovar, setAprovar] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const avisar = useAvisar();
  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value })) });
  const [consultando, setConsultando] = useState(false);
  const [avisoCnpj, setAvisoCnpj] = useState<string | null>(null);

  // Com 14 números no CNPJ, puxa razão social, cidade e UF na BrasilAPI (igual ao app).
  const cnpjDigitos = f.cnpj.replace(/\D/g, '');
  useEffect(() => {
    setAvisoCnpj(null);
    if (cnpjDigitos.length !== 14) return;
    let ativo = true;
    setConsultando(true);
    fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpjDigitos}`)
      .then(async (r) => {
        if (r.status === 404) throw new Error('CNPJ não encontrado na Receita. Preencha os dados à mão.');
        if (!r.ok) throw new Error('Não foi possível consultar o CNPJ agora. Preencha à mão.');
        return r.json();
      })
      .then((d) => {
        if (!ativo) return;
        setF((x) => ({ ...x, razao_social: d.razao_social ?? x.razao_social, cidade: d.municipio ?? x.cidade, uf: d.uf ?? x.uf }));
        setAvisoCnpj(d.razao_social ? `Dados puxados: ${d.razao_social}` : null);
      })
      .catch((e: Error) => ativo && setAvisoCnpj(e.message))
      .finally(() => ativo && setConsultando(false));
    return () => {
      ativo = false;
    };
  }, [cnpjDigitos]);

  async function criar() {
    setErro(null);
    setSalvando(true);
    try {
      const r = await chamarAdminUsuarios<{ ok: true; codigo: string | null }>({ acao: 'criar', ...f, aprovar });
      queryClient.invalidateQueries({ queryKey: ['clientes-painel'] });
      queryClient.invalidateQueries({ queryKey: ['contadores-menu'] });
      avisar(`Acesso criado${r.codigo ? ` (código ${r.codigo})` : ''}. Já pode entrar no app com esse e-mail e senha.`, 'sucesso');
      aoFechar();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      titulo="Novo cliente (criar acesso)"
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" onClick={criar} carregando={salvando}>
            Criar acesso
          </Botao>
        </>
      }>
      <p className="texto-2 pequeno" style={{ marginTop: 0 }}>
        O acesso é criado já com o e-mail confirmado: a pessoa entra no app direto com o e-mail e a senha que você definir aqui.
      </p>
      <Campo rotulo="Nome *">
        <Entrada {...campo('nome')} />
      </Campo>
      <Campo rotulo="E-mail de login *">
        <Entrada type="email" autoComplete="off" {...campo('email')} />
      </Campo>
      <Campo rotulo="Senha *" ajuda="Mínimo 6 caracteres. Aparece na tela pra você conferir e passar à pessoa.">
        <Entrada autoComplete="off" {...campo('senha')} />
      </Campo>
      <Campo rotulo="CNPJ (opcional)" ajuda={consultando ? 'Consultando a Receita...' : (avisoCnpj ?? 'Com os 14 números, a razão social, cidade e UF são preenchidas sozinhas.')}>
        <Entrada inputMode="numeric" placeholder="Somente números" {...campo('cnpj')} />
      </Campo>
      <Campo rotulo="Razão social (opcional)">
        <Entrada placeholder={consultando ? 'Consultando...' : ''} {...campo('razao_social')} />
      </Campo>
      <Campo rotulo="WhatsApp (opcional)">
        <Entrada inputMode="tel" {...campo('telefone')} />
      </Campo>
      <div className="linha">
        <Campo rotulo="Cidade (opcional)">
          <Entrada {...campo('cidade')} />
        </Campo>
        <Campo rotulo="UF">
          <Entrada maxLength={2} {...campo('uf')} />
        </Campo>
      </div>
      <label className="linha" style={{ gap: 8 }}>
        <input type="checkbox" checked={aprovar} onChange={(e) => setAprovar(e.target.checked)} />
        <span>Já deixar aprovado (pode comprar na hora)</span>
      </label>
      {erro ? <div className="caixa-erro">{erro}</div> : null}
    </Modal>
  );
}

export function ModalAprovar({ cliente, aoFechar }: { cliente: Pick<ClienteLinha, 'id' | 'nome' | 'razao_social' | 'cnpj' | 'cidade' | 'uf'>; aoFechar: () => void }) {
  const [limite, setLimite] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const avisar = useAvisar();

  async function aprovar() {
    const valor = limite.trim() ? lerNumero(limite) : null;
    if (limite.trim() && (valor === null || valor < 0)) return setErro('Limite inválido.');
    setSalvando(true);
    const { error } = await supabase.from('perfis').update({ cadastro_aprovado: true, limite_credito: valor }).eq('id', cliente.id);
    setSalvando(false);
    if (error) return setErro(mensagemErro(error));
    queryClient.invalidateQueries({ queryKey: ['clientes-painel'] });
    queryClient.invalidateQueries({ queryKey: ['cliente-painel', cliente.id] });
    queryClient.invalidateQueries({ queryKey: ['contadores-menu'] });
    avisar('Cadastro aprovado: o cliente já pode comprar', 'sucesso');
    aoFechar();
  }

  return (
    <Modal
      titulo="Aprovar cadastro"
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" onClick={aprovar} carregando={salvando}>
            Aprovar
          </Botao>
        </>
      }>
      <div className="pilha" style={{ gap: 4 }}>
        <strong>{cliente.razao_social || cliente.nome}</strong>
        <span className="texto-2">
          CNPJ {cnpj(cliente.cnpj)} · {[cliente.cidade, cliente.uf].filter(Boolean).join('/')}
        </span>
      </div>
      <Campo rotulo="Limite de crédito (opcional)" ajuda="Deixe vazio pra não limitar.">
        <Entrada prefixo="R$" value={limite} onChange={(e) => setLimite(e.target.value)} inputMode="decimal" />
      </Campo>
      {erro ? <div className="caixa-erro">{erro}</div> : null}
    </Modal>
  );
}
