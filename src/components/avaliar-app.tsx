import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { BrandColors, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import {
  abrirAvaliacaoNaLoja,
  aoPedirAvaliacaoDeTeste,
  contarAberturaEDecidir,
  enviarAvaliacao,
  marcarConcluido,
  marcarPerguntado,
} from '@/lib/avaliacao-app';
import { supabase } from '@/lib/supabase';

type Etapa = 'estrelas' | 'comentario' | 'obrigado';

// Pedido de nota estilo "Curtindo o app?": cartão com 5 estrelas. 4–5 estrelas
// levam à página de avaliação da loja; 1–3 pedem um comentário que chega
// direto pra equipe (painel → Avaliações), em vez de virar nota ruim pública.
export function AvaliarApp() {
  const { session, perfil } = useAuth();
  const [visivel, setVisivel] = useState(false);
  const [etapa, setEtapa] = useState<Etapa>('estrelas');
  const [estrelas, setEstrelas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [teste, setTeste] = useState(false);

  useEffect(
    () =>
      aoPedirAvaliacaoDeTeste(() => {
        setTeste(true);
        setEtapa('estrelas');
        setEstrelas(0);
        setComentario('');
        setVisivel(true);
      }),
    [],
  );

  const elegivel = !!session && perfil?.tipo === 'cliente' && perfil.cadastro_aprovado;

  useEffect(() => {
    if (!elegivel || !session) return;
    let cancelado = false;
    let timer: ReturnType<typeof setTimeout>;
    (async () => {
      const { count } = await supabase.from('pedidos').select('id', { count: 'exact', head: true }).eq('cliente_id', session.user.id);
      const pedir = await contarAberturaEDecidir((count ?? 0) > 0);
      // Espera um pouco: não interrompe quem acabou de abrir o app.
      if (pedir && !cancelado) timer = setTimeout(() => !cancelado && setVisivel(true), 20000);
    })();
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [elegivel, session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function agoraNao() {
    setVisivel(false);
    if (teste) return setTeste(false);
    await marcarPerguntado();
  }

  async function escolher(n: number) {
    setEstrelas(n);
    if (!session) return;
    if (n >= 4) {
      if (!teste) {
        await enviarAvaliacao(session.user.id, n);
        await marcarConcluido();
      }
      setEtapa('obrigado');
      if (!teste) void abrirAvaliacaoNaLoja();
    } else {
      setEtapa('comentario');
    }
  }

  async function enviarComentario() {
    if (!session) return;
    setEnviando(true);
    if (!teste) {
      await enviarAvaliacao(session.user.id, estrelas, comentario);
      await marcarConcluido();
    }
    setEnviando(false);
    setEtapa('obrigado');
  }

  if (!visivel) return null;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={agoraNao}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fundo}>
        <View style={styles.cartao}>
          <Image source={require('../../assets/images/icon.png')} style={styles.icone} />

          {etapa === 'estrelas' ? (
            <>
              <ThemedText type="title" style={styles.titulo}>
                Curtindo o app da Raio de Luz?
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.texto}>
                Toque em uma estrela para avaliar o aplicativo.
              </ThemedText>
              <View style={styles.estrelas}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable key={n} onPress={() => escolher(n)} hitSlop={6} accessibilityLabel={`${n} estrelas`}>
                    <Ionicons name={n <= estrelas ? 'star' : 'star-outline'} size={36} color={BrandColors.dourado} />
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={agoraNao} style={styles.agoraNao}>
                <ThemedText style={styles.agoraNaoTexto}>Agora não</ThemedText>
              </Pressable>
            </>
          ) : null}

          {etapa === 'comentario' ? (
            <>
              <ThemedText type="title" style={styles.titulo}>
                O que podemos melhorar?
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.texto}>
                Sua opinião chega direto para a nossa equipe.
              </ThemedText>
              <View style={styles.campo}>
                <TextField value={comentario} onChangeText={setComentario} placeholder="Conte o que não gostou ou o que falta" multiline maxLength={1500} />
              </View>
              <Button titulo="Enviar" onPress={enviarComentario} carregando={enviando} />
              <Pressable onPress={agoraNao} style={styles.agoraNao}>
                <ThemedText style={styles.agoraNaoTexto}>Agora não</ThemedText>
              </Pressable>
            </>
          ) : null}

          {etapa === 'obrigado' ? (
            <>
              <ThemedText type="title" style={styles.titulo}>
                Obrigado! 🙏
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.texto}>
                {estrelas >= 4 ? 'Sua avaliação ajuda muito a Raio de Luz.' : 'Recebemos o seu comentário e vamos trabalhar nisso.'}
              </ThemedText>
              <Button
                titulo="Fechar"
                onPress={() => {
                  setVisivel(false);
                  setTeste(false);
                }}
              />
            </>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  cartao: { width: '100%', maxWidth: 340, backgroundColor: '#ffffff', borderRadius: 18, padding: Spacing.four, alignItems: 'center', gap: Spacing.two },
  icone: { width: 64, height: 64, borderRadius: 14 },
  titulo: { fontSize: 18, lineHeight: 24, textAlign: 'center', color: BrandColors.fundoEscuro },
  texto: { textAlign: 'center' },
  estrelas: { flexDirection: 'row', gap: Spacing.two, marginVertical: Spacing.two },
  campo: { alignSelf: 'stretch' },
  agoraNao: { paddingVertical: Spacing.two },
  agoraNaoTexto: { color: '#2B7DE9' },
});
