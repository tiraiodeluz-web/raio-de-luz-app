import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarraAbas } from '@/components/barra-abas';
import { Button } from '@/components/button';
import { CabecalhoVoltar } from '@/components/cabecalho-voltar';
import { textoAdicionado } from '@/components/comprar-rapido';
import { ProdutoCard } from '@/components/produto-card';
import { SecaoCabecalho } from '@/components/secao-cabecalho';
import { SeletorQuantidade } from '@/components/seletor-quantidade';
import { SeletorVariacao } from '@/components/seletor-variacao';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ALTURA_BARRA_ABAS } from '@/constants/barra-abas';
import { BrandColors, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { useAdicionarAoCarrinho } from '@/lib/carrinho';
import { compartilharProduto } from '@/lib/compartilhar';
import { useAlternarFavorito, useFavoritosIds } from '@/lib/favoritos';
import { formatarReais, percentualDesconto, precoExibido } from '@/lib/formatacao';
import { ehSantoPersonalizado, useProdutoDetalhe, useProdutosRecomendados, useRegistrarVisualizacao, type SantoDoProduto, type VariacaoProduto } from '@/lib/produtos';
import { useToast } from '@/lib/toast-context';
import { useVoarCarrinho } from '@/lib/voar-carrinho';
import { useRecursos20 } from '@/lib/versao-app';
import { urlImagem } from '@/lib/imagem';
import { prefetchImagens } from '@/lib/prefetch-imagens';

export default function DetalheProdutoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const { data, isLoading } = useProdutoDetalhe(id);
  useRegistrarVisualizacao(id);
  const adicionar = useAdicionarAoCarrinho();
  const { mostrarToast } = useToast();
  const { voar, medirCentro } = useVoarCarrinho();
  const botaoRef = useRef<View>(null);
  const insets = useSafeAreaInsets();
  const { data: favoritosIds } = useFavoritosIds();
  const alternarFavorito = useAlternarFavorito();

  const recursos20 = useRecursos20();
  const recomendados = useProdutosRecomendados(recursos20 ? id : undefined);

  const [santoEscolhido, setSantoEscolhido] = useState<SantoDoProduto | null>(null);
  const [variacaoEscolhida, setVariacaoEscolhida] = useState<VariacaoProduto | null>(null);
  const [quantidade, setQuantidade] = useState(1);
  const [textoPersonalizacao, setTextoPersonalizacao] = useState('');
  const [erroPersonalizacao, setErroPersonalizacao] = useState(false);

  useEffect(() => {
    if (data) {
      // Produto com variações abre na primeira (a mais barata) e o mínimo é o dela.
      const primeira = data.variacoes[0] ?? null;
      setVariacaoEscolhida(primeira);
      setQuantidade(primeira?.embalagem ?? data.produto.embalagem);
      // Prioriza um santo com foto pra já abrir com a miniatura selecionada
      // visível; sem nenhuma foto, cai pro primeiro da lista mesmo.
      const padrao = data.santos.find((santo) => santo.fotoUrl || ehSantoPersonalizado(santo)) ?? data.santos[0] ?? null;
      setSantoEscolhido(padrao);
    }
  }, [data]);

  // Baixa em segundo plano as fotos grandes de todos os santos assim que o
  // produto abre: ao tocar em outro santo, a foto já está no aparelho e troca
  // na hora. (Hook antes do retorno de "carregando" — regra dos hooks.)
  useEffect(() => {
    if (!data?.produto.personalizavel) return;
    const urls = data.santos
      .map((santo) => (santo.fotoUrl ? urlImagem(santo.fotoUrl, 'grande') : undefined))
      .filter((u): u is string => !!u)
      .slice(0, 24);
    prefetchImagens(urls);
  }, [data]);

  // Trocar de santo limpa o texto digitado — personalização é por variação
  // escolhida, não faz sentido carregar texto de outro santo.
  useEffect(() => {
    setTextoPersonalizacao('');
    setErroPersonalizacao(false);
  }, [santoEscolhido?.id]);

  if (isLoading || !data) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <CabecalhoVoltar />
        <ActivityIndicator style={styles.carregando} />
        <View style={styles.espaco} />
        <BarraAbas />
      </SafeAreaView>
    );
  }

  const { produto, santos, variacoes } = data;
  const embalagem = variacaoEscolhida?.embalagem ?? produto.embalagem;
  const precoCheio = variacaoEscolhida?.preco ?? produto.preco;
  const precoPromocional = variacaoEscolhida ? variacaoEscolhida.preco_promocional : produto.preco_promocional;
  const precisaEscolherSanto = produto.personalizavel && santos.length > 0;
  const precisaPersonalizar = ehSantoPersonalizado(santoEscolhido);
  const foto = (precisaEscolherSanto && santoEscolhido?.fotoUrl) || variacaoEscolhida?.imagem_url || produto.imagem_principal;
  const preco = precoExibido(precoCheio, precoPromocional);
  const desconto = percentualDesconto(precoCheio, precoPromocional);

  async function adicionarAoCarrinho() {
    // Regra 17 (bug corrigido): sem login, manda para o Login como no resto do app.
    if (!session) {
      router.push('/(auth)/login');
      return;
    }
    if (precisaPersonalizar && !textoPersonalizacao.trim()) {
      setErroPersonalizacao(true);
      return;
    }
    const origem = await medirCentro(botaoRef);
    adicionar.mutate(
      {
        produtoId: produto.id,
        quantidade,
        santoId: santoEscolhido?.id ?? null,
        santoNome: santoEscolhido?.nome ?? null,
        variacaoId: variacaoEscolhida?.id ?? null,
        variacaoRotulo: variacaoEscolhida?.rotulo ?? null,
        fotoUrl: foto,
        personalizacao: precisaPersonalizar ? textoPersonalizacao.trim() : null,
        produtoSnapshot: {
          nome: produto.nome,
          sku: produto.sku,
          preco: precoCheio,
          preco_promocional: precoPromocional,
          imagem_principal: produto.imagem_principal,
          embalagem,
        },
      },
      {
        onSuccess: (resultado) => {
          setTextoPersonalizacao('');
          mostrarToast(textoAdicionado(quantidade, resultado.offline));
          if (origem) voar(origem);
        },
        onError: (erro) => mostrarToast(erro instanceof Error ? erro.message : 'Não foi possível adicionar ao carrinho.'),
      },
    );
  }

  const favoritado = favoritosIds?.has(produto.id) ?? false;
  function tocarFavorito() {
    if (!session) {
      router.push('/(auth)/login');
      return;
    }
    alternarFavorito.mutate({ produtoId: produto.id, favoritado });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <CabecalhoVoltar
        titulo="Detalhes do Produto"
        acao={
          recursos20 ? (
            <Pressable onPress={() => compartilharProduto(produto.id, produto.nome)} hitSlop={8} style={styles.compartilhar}>
              <Ionicons name="share-social-outline" size={22} color={BrandColors.fundoEscuro} />
            </Pressable>
          ) : null
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.fotoContainer}>
          {foto ? (
            <Image
              source={{ uri: urlImagem(foto, 'grande') }}
              // Enquanto a foto grande não chega, mostra a miniatura do santo (já
              // no aparelho, vem da faixa de miniaturas) ampliada: troca instantânea.
              placeholder={santoEscolhido?.miniaturaUrl ? { uri: urlImagem(santoEscolhido.miniaturaUrl, 'miniatura') } : undefined}
              placeholderContentFit="contain"
              cachePolicy="memory-disk"
              transition={120}
              style={styles.foto}
              contentFit="contain"
            />
          ) : null}
        </View>

        {precisaEscolherSanto ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.listaSantos}>
            {santos
              .map((santo) => {
                const selecionado = santo.id === santoEscolhido?.id;
                return (
                  <Pressable
                    key={santo.id}
                    style={[styles.santoMiniatura, selecionado && styles.santoSelecionado]}
                    onPress={() => setSantoEscolhido(santo)}>
                    {santo.miniaturaUrl ? (
                      <Image source={{ uri: urlImagem(santo.miniaturaUrl, 'miniatura') }} style={styles.santoFoto} contentFit="cover" cachePolicy="memory-disk" />
                    ) : (
                      <View style={styles.santoSemFoto}>
                        <Ionicons name="create-outline" size={22} color={BrandColors.fundoEscuro} />
                      </View>
                    )}
                  </Pressable>
                );
              })}
          </ScrollView>
        ) : null}

        <View style={styles.corpo}>
          <View style={styles.linhaNome}>
            <ThemedText type="title" style={styles.nomeFlex}>
              {produto.nome}
            </ThemedText>
            <Pressable onPress={tocarFavorito} hitSlop={8}>
              <Ionicons name={favoritado ? 'heart' : 'heart-outline'} size={26} color={favoritado ? '#D64545' : BrandColors.fundoEscuro} />
            </Pressable>
          </View>
          <ThemedText themeColor="textSecondary">Embalagem: {embalagem}</ThemedText>

          <View style={styles.precos}>
            {desconto > 0 ? (
              <ThemedText themeColor="textSecondary" style={styles.precoRiscado}>
                {formatarReais(precoCheio)}
              </ThemedText>
            ) : null}
            <ThemedText type="title" style={styles.precoAtual}>
              {formatarReais(preco)}
            </ThemedText>
          </View>

          {desconto > 0 ? (
            <View style={styles.selo}>
              <ThemedText type="small" style={styles.seloTexto}>
                {desconto}% OFF
              </ThemedText>
            </View>
          ) : null}

          <SeletorVariacao
            variacoes={variacoes}
            selecionada={variacaoEscolhida}
            onSelecionar={(v) => {
              setVariacaoEscolhida(v);
              setQuantidade(v.embalagem);
            }}
          />

          {precisaEscolherSanto ? (
            <ThemedText themeColor="textSecondary">Santo: {santoEscolhido?.nome ?? '—'}</ThemedText>
          ) : null}

          {precisaPersonalizar ? (
            <TextField
              rotulo="Como você quer a personalização?"
              value={textoPersonalizacao}
              onChangeText={(texto) => {
                setTextoPersonalizacao(texto);
                if (erroPersonalizacao) setErroPersonalizacao(false);
              }}
              placeholder="Ex.: nome, frase, data..."
              multiline
              erro={erroPersonalizacao ? 'Informe como você quer a personalização.' : undefined}
            />
          ) : null}

          <View style={styles.secaoQuantidade}>
            <ThemedText type="smallBold">Quantidade</ThemedText>
            <SeletorQuantidade quantidade={quantidade} embalagem={embalagem} onAlterar={setQuantidade} />
          </View>

          {produto.descricao ? <ThemedText themeColor="textSecondary">{produto.descricao}</ThemedText> : null}
        </View>

        {recursos20 && recomendados.data && recomendados.data.length > 0 ? (
          <View style={styles.secaoRecomendados}>
            <SecaoCabecalho titulo="Recomendados" />
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={recomendados.data}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listaRecomendados}
              renderItem={({ item }) => (
                <View style={styles.cardRecomendado}>
                  <ProdutoCard produto={item} />
                </View>
              )}
            />
          </View>
        ) : null}
      </ScrollView>

      {/* Botão flutuante: só o azul, sem faixa branca atrás, logo acima da barra de abas. */}
      <View ref={botaoRef} collapsable={false} style={[styles.rodape, { bottom: ALTURA_BARRA_ABAS + insets.bottom + Spacing.three }]}>
        <Button
          titulo="Adicionar ao carrinho"
          icone="cart"
          onPress={adicionarAoCarrinho}
          carregando={adicionar.isPending}
        />
      </View>
      <BarraAbas />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff' },
  carregando: { marginTop: Spacing.five },
  espaco: { flex: 1 },
  compartilhar: { marginLeft: 'auto', padding: Spacing.half },
  scroll: { paddingBottom: 110 },
  fotoContainer: { aspectRatio: 1, backgroundColor: '#ffffff' },
  foto: { width: '100%', height: '100%' },
  selo: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E8E3E',
    borderRadius: 6,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  seloTexto: { color: '#ffffff', fontWeight: '700' },
  corpo: { padding: Spacing.three, gap: Spacing.two },
  linhaNome: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  nomeFlex: { flex: 1, fontSize: 22, lineHeight: 28, color: BrandColors.fundoEscuro },
  precos: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  precoRiscado: { textDecorationLine: 'line-through' },
  precoAtual: { fontSize: 24, lineHeight: 30, color: BrandColors.fundoEscuro },
  listaSantos: { paddingHorizontal: Spacing.three, gap: Spacing.two },
  santoMiniatura: { width: 56, height: 56, borderRadius: 8, overflow: 'hidden', borderWidth: 2, borderColor: '#E5E6EC' },
  santoSelecionado: { borderColor: BrandColors.fundoEscuro },
  santoFoto: { width: '100%', height: '100%' },
  santoSemFoto: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F1EB' },
  secaoQuantidade: { gap: Spacing.two },
  secaoRecomendados: { gap: Spacing.two, marginTop: Spacing.four },
  listaRecomendados: { paddingHorizontal: Spacing.three, gap: Spacing.three },
  cardRecomendado: { width: 162 },
  rodape: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    borderRadius: 999,
    backgroundColor: BrandColors.fundoEscuro,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
});
