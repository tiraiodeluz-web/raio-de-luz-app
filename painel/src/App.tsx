import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import { Estrutura } from './componentes/estrutura';
import { Carregando } from './componentes/ui';
import { useSessao } from './lib/sessao';
import { PaginaBanners } from './paginas/banners';
import { PaginaCatalogos, PaginaCategorias, PaginaSantos } from './paginas/cadastros';
import { PaginaCarrinhos } from './paginas/carrinhos';
import { PaginaCliente } from './paginas/cliente';
import { PaginaEquipe } from './paginas/equipe';
import { PaginaClientes } from './paginas/clientes';
import { PaginaCupons } from './paginas/cupons';
import { PaginaCustoIa } from './paginas/custo-ia';
import { PaginaErros } from './paginas/erros';
import { PaginaKits } from './paginas/kits';
import { PaginaIcone } from './paginas/icone';
import { PaginaInicio } from './paginas/inicio';
import { PaginaLogin } from './paginas/login';
import { PaginaNotificacoes } from './paginas/notificacoes';
import { PaginaPontos } from './paginas/pontos';
import { PaginaPedido } from './paginas/pedido';
import { PaginaPedidos } from './paginas/pedidos';
import { PaginaProduto } from './paginas/produto';
import { PaginaAgruparVariacoes } from './paginas/agrupar-variacoes';
import { PaginaAvaliacoes } from './paginas/avaliacoes';
import { PaginaProdutos } from './paginas/produtos';
import { PaginaRelatorios } from './paginas/relatorios';

// A importação traz o leitor de .xlsx (pesado): só carrega quando abrir a tela.
const PaginaImportar = lazy(() => import('./paginas/importar').then((m) => ({ default: m.PaginaImportar })));

export function App() {
  const { session, perfil, carregando } = useSessao();

  if (carregando) return <Carregando texto="Abrindo o painel..." />;
  if (!session || (perfil?.tipo !== 'admin' && perfil?.tipo !== 'vendedora' && perfil?.tipo !== 'catalogo')) return <PaginaLogin />;

  // Catálogo (ex.: gráfica): só o que está no menu Catálogo do painel.
  if (perfil.tipo === 'catalogo') {
    return (
      <Routes>
        <Route element={<Estrutura />}>
          <Route index element={<Navigate to="/produtos" replace />} />
          <Route path="produtos" element={<PaginaProdutos />} />
          <Route path="produtos/:id" element={<PaginaProduto />} />
          <Route
            path="importar"
            element={
              <Suspense fallback={<Carregando />}>
                <PaginaImportar />
              </Suspense>
            }
          />
          <Route path="agrupar-variacoes" element={<PaginaAgruparVariacoes />} />
          <Route path="categorias" element={<PaginaCategorias />} />
          <Route path="catalogos" element={<PaginaCatalogos />} />
          <Route path="santos" element={<PaginaSantos />} />
          <Route path="kits" element={<PaginaKits />} />
          <Route path="banners" element={<PaginaBanners />} />
          <Route path="*" element={<Navigate to="/produtos" replace />} />
        </Route>
      </Routes>
    );
  }

  // Vendedora: só consulta os clientes dela (clientes, pedidos e carrinhos abandonados).
  if (perfil.tipo === 'vendedora') {
    return (
      <Routes>
        <Route element={<Estrutura />}>
          <Route index element={<Navigate to="/clientes" replace />} />
          <Route path="pedidos" element={<PaginaPedidos />} />
          <Route path="pedidos/:id" element={<PaginaPedido />} />
          <Route path="clientes" element={<PaginaClientes />} />
          <Route path="clientes/:id" element={<PaginaCliente />} />
          <Route path="carrinhos" element={<PaginaCarrinhos />} />
          <Route path="*" element={<Navigate to="/clientes" replace />} />
        </Route>
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Estrutura />}>
        <Route index element={<PaginaInicio />} />
        <Route path="pedidos" element={<PaginaPedidos />} />
        <Route path="pedidos/:id" element={<PaginaPedido />} />
        <Route path="clientes" element={<PaginaClientes />} />
        <Route path="clientes/:id" element={<PaginaCliente />} />
        <Route path="carrinhos" element={<PaginaCarrinhos />} />
        <Route path="equipe" element={<PaginaEquipe />} />
        <Route path="cupons" element={<PaginaCupons />} />
        <Route path="produtos" element={<PaginaProdutos />} />
        <Route path="produtos/:id" element={<PaginaProduto />} />
        <Route
          path="importar"
          element={
            <Suspense fallback={<Carregando />}>
              <PaginaImportar />
            </Suspense>
          }
        />
        <Route path="agrupar-variacoes" element={<PaginaAgruparVariacoes />} />
        <Route path="categorias" element={<PaginaCategorias />} />
        <Route path="catalogos" element={<PaginaCatalogos />} />
        <Route path="santos" element={<PaginaSantos />} />
        <Route path="pontos" element={<PaginaPontos />} />
        <Route path="notificacoes" element={<PaginaNotificacoes />} />
        <Route path="icone" element={<PaginaIcone />} />
        <Route path="kits" element={<PaginaKits />} />
        <Route path="banners" element={<PaginaBanners />} />
        <Route path="relatorios" element={<PaginaRelatorios />} />
        <Route path="custo-ia" element={<PaginaCustoIa />} />
        <Route path="erros" element={<PaginaErros />} />
        <Route path="avaliacoes" element={<PaginaAvaliacoes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
