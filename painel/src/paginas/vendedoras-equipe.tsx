import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useAvisar } from '../componentes/avisos';
import { Tabela } from '../componentes/tabela';
import { Botao, Campo, CaixaErro, Carregando, Cartao, Entrada, Modal, Vazio } from '../componentes/ui';
import { mensagemErro } from '../lib/erros';
import { estaOnline } from '../lib/dados';
import { data, relativo } from '../lib/formato';
import { supabase } from '../lib/supabase';
import { chamarAdminUsuarios, useEmails } from '../lib/usuarios';
import { useVendedoras, type Vendedora } from '../lib/vendedoras';

// Contas de vendedora: cada uma só enxerga (no painel e no app) os clientes
// que você atribuir a ela na ficha do cliente. Só consulta, não altera nada.
export function VendedorasEquipe({ tipo = 'vendedora' }: { tipo?: 'vendedora' | 'catalogo' }) {
  const ehCatalogo = tipo === 'catalogo';
  const avisar = useAvisar();
  const queryClient = useQueryClient();
  const vendedoras = useVendedoras(tipo);
  const lista = vendedoras.data ?? [];
  const emails = useEmails(lista.map((v) => v.id)).data ?? {};
  const [criando, setCriando] = useState(false);
  const [alterando, setAlterando] = useState<{ v: Vendedora; tipo: 'senha' | 'email' } | null>(null);

  const contagem = useQuery({
    queryKey: ['vendedoras-clientes-contagem', lista.map((v) => v.id).join(',')],
    enabled: lista.length > 0,
    queryFn: async () => {
      const { data: linhas, error } = await supabase.from('perfis').select('vendedora_id').not('vendedora_id', 'is', null);
      if (error) throw error;
      const mapa: Record<string, number> = {};
      for (const l of linhas) if (l.vendedora_id) mapa[l.vendedora_id] = (mapa[l.vendedora_id] ?? 0) + 1;
      return mapa;
    },
  });

  async function tirarAcesso(v: Vendedora) {
    if (!confirm(ehCatalogo ? `Tirar o acesso de ${v.nome}? Ele deixa de entrar no painel.` : `Tirar o acesso de vendedora de ${v.nome}? Os clientes dela ficam sem vendedora e ela deixa de entrar no painel.`)) return;
    if (!ehCatalogo) {
      const { error: e1 } = await supabase.from('perfis').update({ vendedora_id: null }).eq('vendedora_id', v.id);
      if (e1) return avisar(mensagemErro(e1), 'erro');
    }
    const { error: e2 } = await supabase.from('perfis').update({ tipo: 'cliente' }).eq('id', v.id);
    if (e2) return avisar(mensagemErro(e2), 'erro');
    avisar(`${v.nome} não tem mais esse acesso`, 'sucesso');
    queryClient.invalidateQueries({ queryKey: ['vendedoras-painel'] });
    queryClient.invalidateQueries({ queryKey: ['acessos-catalogo-painel'] });
    queryClient.invalidateQueries({ queryKey: ['clientes-painel'] });
  }

  return (
    <>
      <Cartao titulo={ehCatalogo ? 'Acesso ao catálogo (ex.: gráfica)' : 'Vendedoras'} acoes={<Botao variante="primario" onClick={() => setCriando(true)}>{ehCatalogo ? '+ Novo acesso' : '+ Nova vendedora'}</Botao>} semCorpo>
        {vendedoras.isLoading ? (
          <Carregando />
        ) : vendedoras.error ? (
          <div className="cartao-corpo">
            <CaixaErro erro={vendedoras.error} tentarDeNovo={() => vendedoras.refetch()} />
          </div>
        ) : (
          <Tabela
            linhas={lista}
            chaveLinha={(v) => v.id}
            vazio={
              ehCatalogo ? (
                <Vazio icone="🖨️" titulo="Nenhum acesso de catálogo ainda">Crie o acesso: a pessoa só vê Produtos, Importar planilha, Agrupar variações, Categorias, Catálogos, Santos, Kits e Banners.</Vazio>
              ) : (
                <Vazio icone="🧑‍💼" titulo="Nenhuma vendedora ainda">Crie o acesso e depois atribua os clientes dela na ficha de cada cliente.</Vazio>
              )
            }
            colunas={[
              { chave: 'nome', titulo: 'Nome', ordenar: (v) => v.nome, celula: (v) => <span className="forte">{v.nome}</span> },
              { chave: 'email', titulo: 'E-mail de login', celula: (v) => emails[v.id] ?? '—' },
              ...(ehCatalogo ? [] : [{ chave: 'clientes', titulo: 'Clientes', classe: 'num', celula: (v: Vendedora) => contagem.data?.[v.id] ?? 0 }]),
              {
                chave: 'acesso',
                titulo: 'Último acesso',
                ordenar: (v) => v.ultimo_acesso,
                celula: (v) => <span className="sem-quebra">{estaOnline(v.ultimo_acesso) ? <strong style={{ color: 'var(--sucesso)' }}>online agora</strong> : relativo(v.ultimo_acesso)}</span>,
              },
              { chave: 'desde', titulo: 'Criada em', celula: (v) => data(v.criado_em) },
              {
                chave: 'acoes',
                titulo: '',
                classe: 'estreito',
                celula: (v) => (
                  <div className="linha" style={{ flexWrap: 'nowrap' }}>
                    <Botao pequeno onClick={() => setAlterando({ v, tipo: 'senha' })}>
                      Nova senha
                    </Botao>
                    <Botao pequeno onClick={() => setAlterando({ v, tipo: 'email' })}>
                      Trocar e-mail
                    </Botao>
                    <Botao pequeno variante="perigo" onClick={() => tirarAcesso(v)}>
                      Tirar acesso
                    </Botao>
                  </div>
                ),
              },
            ]}
          />
        )}
      </Cartao>
      {criando ? <ModalNovaVendedora tipo={tipo} aoFechar={() => setCriando(false)} /> : null}
      {alterando ? <ModalAlterar alvo={alterando} aoFechar={() => setAlterando(null)} /> : null}
    </>
  );
}

function ModalNovaVendedora({ tipo, aoFechar }: { tipo: 'vendedora' | 'catalogo'; aoFechar: () => void }) {
  const [f, setF] = useState({ nome: '', email: '', senha: '' });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const avisar = useAvisar();
  const queryClient = useQueryClient();
  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value })) });

  async function criar() {
    setErro(null);
    setSalvando(true);
    try {
      await chamarAdminUsuarios({ acao: 'criar_acesso', tipo, ...f });
      avisar(tipo === 'catalogo' ? 'Acesso criado. Já pode entrar no painel com esse e-mail e senha.' : 'Acesso de vendedora criado. Já pode entrar no app e no painel com esse e-mail e senha.', 'sucesso');
      queryClient.invalidateQueries({ queryKey: ['vendedoras-painel'] });
      queryClient.invalidateQueries({ queryKey: ['acessos-catalogo-painel'] });
      queryClient.invalidateQueries({ queryKey: ['emails-usuarios'] });
      aoFechar();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      titulo={tipo === 'catalogo' ? 'Novo acesso ao catálogo' : 'Nova vendedora'}
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" carregando={salvando} onClick={criar}>
            Criar acesso
          </Botao>
        </>
      }>
      <div className="pilha">
        <Campo rotulo="Nome">
          <Entrada autoFocus {...campo('nome')} />
        </Campo>
        <Campo rotulo="E-mail de login">
          <Entrada type="email" autoComplete="off" {...campo('email')} />
        </Campo>
        <Campo rotulo="Senha" ajuda="Mínimo de 6 caracteres. O acesso já nasce confirmado, sem e-mail de verificação.">
          <Entrada type="text" autoComplete="off" {...campo('senha')} />
        </Campo>
        {erro ? <p style={{ color: 'var(--perigo)' }}>{erro}</p> : null}
      </div>
    </Modal>
  );
}

function ModalAlterar({ alvo, aoFechar }: { alvo: { v: Vendedora; tipo: 'senha' | 'email' }; aoFechar: () => void }) {
  const [valor, setValor] = useState('');
  const [salvando, setSalvando] = useState(false);
  const avisar = useAvisar();
  const queryClient = useQueryClient();
  const ehSenha = alvo.tipo === 'senha';

  async function salvar() {
    setSalvando(true);
    try {
      await chamarAdminUsuarios(ehSenha ? { acao: 'senha', usuario_id: alvo.v.id, senha: valor } : { acao: 'trocar_email', usuario_id: alvo.v.id, email: valor });
      avisar(ehSenha ? 'Senha trocada.' : 'E-mail de login trocado.', 'sucesso');
      queryClient.invalidateQueries({ queryKey: ['emails-usuarios'] });
      aoFechar();
    } catch (e) {
      avisar((e as Error).message, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      titulo={`${ehSenha ? 'Nova senha' : 'Novo e-mail'} · ${alvo.v.nome}`}
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" carregando={salvando} onClick={salvar}>
            Salvar
          </Botao>
        </>
      }>
      <Campo rotulo={ehSenha ? 'Nova senha (mínimo 6 caracteres)' : 'Novo e-mail de login'}>
        <Entrada autoFocus autoComplete="off" type={ehSenha ? 'text' : 'email'} value={valor} onChange={(e) => setValor(e.target.value)} />
      </Campo>
    </Modal>
  );
}
