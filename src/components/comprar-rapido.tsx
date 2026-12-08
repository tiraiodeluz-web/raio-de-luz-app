import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { SeletorQuantidade } from '@/components/seletor-quantidade';
import { SeletorVariacao } from '@/components/seletor-variacao';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { BrandColors, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { useAdicionarAoCarrinho } from '@/lib/carrinho';
import { formatarReais, precoExibido } from '@/lib/formatacao';
import { urlImagem } from '@/lib/imagem';
import { prefetchImagens } from '@/lib/prefetch-imagens';
import { ehSantoPersonalizado, useProdutoDetalhe, type ProdutoResumo, type SantoDoProduto, type VariacaoProduto } from '@/lib/produtos';
import { useToast } from '@/lib/toast-context';
import { useVoarCarrinho } from '@/lib/voar-carrinho';

type Props = {
  produto: ProdutoResumo;
  onFechar: () => void;
};

export function textoAdicionado(quantidade: number, offline: boolean): string {
  if (offline) return 'Sem internet: vai ser enviado ao carrinho quando a conexão voltar.';
  return `${quantidade} ${quantidade === 1 ? 'un. adicionada' : 'un. adicionadas'} ao carrinho`;
}

// Folha "Escolha os detalhes" do botão "Comprar" (Home, ofertas, listas):
// foto, preço, santo, quantidade e o botão de adicionar. Ao adicionar, a
// folha fecha, uma bolinha voa até o carrinho e o aviso diz quantas unidades
// foram. Sem login, vai para o Login.
export function ComprarRapido({ produto, onFechar }: Props) {
  const { session } = useAuth();
  const { data } = useProdutoDetalhe(produto.id);
  const adicionar = useAdicionarAoCarrinho();
  const { mostrarToast } = useToast();
  const { voar, medirCentro } = useVoarCarrinho();
  const botaoRef = useRef<View>(null);
  const insets = useSafeAreaInsets();
  const [tecladoAltura, setTecladoAltura] = useState(0);

  // Só o campo de personalização abre o teclado: a folha sobe junto com ele.
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const mostrar = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setTecladoAltura(e.endCoordinates.height));
    const esconder = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setTecladoAltura(0));
    return () => {
      mostrar.remove();
      esconder.remove();
    };
  }, []);

  const [quantidade, setQuantidade] = useState(produto.embalagem || 1);
  const [santo, setSanto] = useState<SantoDoProduto | null>(null);
  const [variacao, setVariacao] = useState<VariacaoProduto | null>(null);
  const [texto, setTexto] = useState('');
  const [erroTexto, setErroTexto] = useState(false);

  useEffect(() => {
    if (!session) {
      onFechar();
      router.push('/(auth)/login');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const santos = data?.produto.personalizavel ? data.santos : [];
  const variacoes = data?.variacoes ?? [];
  const embalagem = variacao?.embalagem ?? produto.embalagem ?? 1;
  const precoCheio = variacao?.preco ?? produto.preco;
  const precoPromocional = variacao ? variacao.preco_promocional : produto.preco_promocional;

  // Produto com variações abre na primeira, com o mínimo dela.
  useEffect(() => {
    if (variacoes.length > 0 && !variacao) {
      setVariacao(variacoes[0]);
      setQuantidade(variacoes[0].embalagem);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  const precisaSanto = santos.length > 0;

  // Já abre com um santo marcado (o primeiro com foto), como na tela do produto.
  useEffect(() => {
    if (santos.length > 0 && !santo) {
      setSanto(santos.find((s) => s.fotoUrl || ehSantoPersonalizado(s)) ?? santos[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Baixa em segundo plano as fotos de todos os santos (no tamanho desta folha):
  // ao trocar de santo, a foto já está no aparelho e aparece na hora.
  useEffect(() => {
    const urls = santos
      .map((s) => (s.fotoUrl ? urlImagem(s.fotoUrl, 'card') : undefined))
      .filter((u): u is string => !!u)
      .slice(0, 24);
    prefetchImagens(urls);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  useEffect(() => {
    setTexto('');
    setErroTexto(false);
  }, [santo?.id]);

  const personalizado = ehSantoPersonalizado(santo);
  const foto = (precisaSanto && santo?.fotoUrl) || variacao?.imagem_url || produto.imagem_principal;
  const preco = precoExibido(precoCheio, precoPromocional);

  async function aoAdicionar() {
    if (personalizado && !texto.trim()) {
      setErroTexto(true);
      return;
    }
    const origem = await medirCentro(botaoRef);
    try {
      const resultado = await adicionar.mutateAsync({
        produtoId: produto.id,
        quantidade,
        santoId: precisaSanto ? santo?.id ?? null : null,
        santoNome: precisaSanto ? santo?.nome ?? null : null,
        variacaoId: variacao?.id ?? null,
        variacaoRotulo: variacao?.rotulo ?? null,
        fotoUrl: foto,
        personalizacao: personalizado ? texto.trim() : null,
        produtoSnapshot: {
          nome: produto.nome,
          sku: produto.sku,
          preco: precoCheio,
          preco_promocional: precoPromocional,
          imagem_principal: produto.imagem_principal,
          embalagem,
        },
      });
      mostrarToast(textoAdicionado(quantidade, resultado.offline));
      onFechar();
      if (origem) voar(origem);
    } catch (erro) {
      mostrarToast(erro instanceof Error ? erro.message : 'Não foi possível adicionar ao carrinho.');
    }
  }

  if (!session) return null;

  return (
    <Modal visible animationType="slide" transparent statusBarTranslucent navigationBarTranslucent onRequestClose={onFechar}>
      {/* Folha simples presa na borda de baixo: o espaço do indicador do iPhone / botões do
          Android vira margem branca DENTRO dela, e a folha sobe junto com o teclado. */}
      <View style={styles.raiz}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onFechar} accessibilityLabel="Fechar" />
        <View style={[styles.folha, { paddingBottom: tecladoAltura > 0 ? 0 : insets.bottom, marginBottom: tecladoAltura }]}>
          <View style={styles.cabecalho}>
            <ThemedText type="smallBold" style={styles.tituloFolha}>
              Escolha os detalhes
            </ThemedText>
            <Pressable onPress={onFechar} hitSlop={10}>
              <Ionicons name="close" size={22} color={BrandColors.fundoEscuro} />
            </Pressable>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" style={styles.rolagem} contentContainerStyle={styles.conteudo}>
            <View style={styles.fotoContainer}>
              {foto ? (
                <Image
                  source={{ uri: urlImagem(foto, 'card') }}
                  // A miniatura do santo já está no aparelho: aparece na hora e a foto nítida entra por cima.
                  placeholder={santo?.miniaturaUrl ? { uri: urlImagem(santo.miniaturaUrl, 'miniatura') } : undefined}
                  placeholderContentFit="contain"
                  style={styles.foto}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  transition={120}
                />
              ) : null}
            </View>

            <ThemedText type="smallBold" numberOfLines={2} style={styles.nome}>
              {produto.nome}
            </ThemedText>
            <ThemedText type="title" style={styles.preco}>
              {formatarReais(preco)}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Mínimo: {embalagem} un.
            </ThemedText>

            <SeletorVariacao
              variacoes={variacoes}
              selecionada={variacao}
              onSelecionar={(v) => {
                setVariacao(v);
                setQuantidade(v.embalagem);
              }}
            />

            {precisaSanto ? (
              <View style={styles.bloco}>
                <ThemedText type="smallBold">Santo: {santo?.nome ?? '—'}</ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.listaSantos}>
                  {santos.map((s) => (
                    <Pressable
                      key={s.id}
                      style={[styles.santo, s.id === santo?.id && styles.santoSelecionado]}
                      onPress={() => setSanto(s)}>
                      {s.miniaturaUrl ? (
                        <Image source={{ uri: urlImagem(s.miniaturaUrl, 'miniatura') }} style={styles.santoFoto} contentFit="cover" cachePolicy="memory-disk" />
                      ) : (
                        <View style={styles.santoSemFoto}>
                          <Ionicons name="create-outline" size={20} color={BrandColors.fundoEscuro} />
                        </View>
                      )}
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {personalizado ? (
              <TextField
                rotulo="Como você quer a personalização?"
                value={texto}
                onChangeText={(t) => {
                  setTexto(t);
                  if (erroTexto) setErroTexto(false);
                }}
                placeholder="Ex.: nome, frase, data..."
                multiline
                erro={erroTexto ? 'Informe como você quer a personalização.' : undefined}
              />
            ) : null}

            <View style={styles.bloco}>
              <ThemedText type="smallBold">Quantidade</ThemedText>
              <SeletorQuantidade quantidade={quantidade} embalagem={embalagem} onAlterar={setQuantidade} />
            </View>

            {/* Botão logo abaixo da quantidade: só o azul, com sombra, sem faixa branca. */}
            <View ref={botaoRef} collapsable={false} style={styles.botaoAdicionar}>
              <Button
                titulo={`Adicionar ao carrinho · ${quantidade} un.`}
                icone="cart"
                onPress={aoAdicionar}
                carregando={adicionar.isPending}
                disabled={!data}
              />
            </View>
          </ScrollView>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  folha: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88%', backgroundColor: '#ffffff' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.three },
  tituloFolha: { fontSize: 16, color: BrandColors.fundoEscuro },
  rolagem: { flexShrink: 1 },
  conteudo: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.four, gap: Spacing.two },
  fotoContainer: { height: 130, backgroundColor: '#ffffff' },
  foto: { width: '100%', height: '100%' },
  nome: { color: BrandColors.fundoEscuro },
  preco: { fontSize: 24, lineHeight: 30, color: BrandColors.fundoEscuro },
  bloco: { gap: Spacing.two },
  listaSantos: { gap: Spacing.two },
  santo: { width: 52, height: 52, borderRadius: 8, overflow: 'hidden', borderWidth: 2, borderColor: '#E5E6EC' },
  santoSelecionado: { borderColor: BrandColors.fundoEscuro },
  santoFoto: { width: '100%', height: '100%' },
  santoSemFoto: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F1EB' },
  botaoAdicionar: {
    marginTop: Spacing.two,
    borderRadius: 999,
    backgroundColor: BrandColors.fundoEscuro,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
});
