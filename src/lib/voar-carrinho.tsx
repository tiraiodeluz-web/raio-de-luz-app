import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, type View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ALTURA_BARRA_ABAS } from '@/constants/barra-abas';
import { useRecursos20 } from '@/lib/versao-app';

type Ponto = { x: number; y: number };

type VoarContext = {
  // Solta uma bolinha que sai de "origem" e voa até o ícone do carrinho.
  voar: (origem: Ponto) => void;
  // Mede o centro de uma view na tela (pra usar como origem).
  medirCentro: (ref: React.RefObject<View | null>) => Promise<Ponto | null>;
};

const Ctx = createContext<VoarContext | null>(null);

export function useVoarCarrinho() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useVoarCarrinho precisa estar dentro de <VoarCarrinhoProvider>');
  return ctx;
}

const TAMANHO = 26;
const DURACAO = 650;

// Animação estilo Mercado Livre: ao adicionar ao carrinho, uma bolinha sai do
// botão e voa até o ícone do carrinho na barra de baixo, que dá um "pulinho".
export function VoarCarrinhoProvider({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const recursos20 = useRecursos20();

  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const escala = useRef(new Animated.Value(1)).current;
  const opacidade = useRef(new Animated.Value(0)).current;
  const [visivel, setVisivel] = useState(false);

  // As abas dividem a largura por igual; o carrinho é a 4ª (5 abas) ou a 3ª
  // (4 abas, sem a RDL AI na versão Clássica).
  const alvo = useMemo<Ponto>(() => {
    const total = recursos20 ? 5 : 4;
    const indice = recursos20 ? 3 : 2;
    return { x: (width * (indice + 0.5)) / total, y: height - insets.bottom - ALTURA_BARRA_ABAS / 2 - 4 };
  }, [width, height, insets.bottom, recursos20]);

  const voar = useCallback(
    (origem: Ponto) => {
      x.setValue(origem.x - TAMANHO / 2);
      y.setValue(origem.y - TAMANHO / 2);
      escala.setValue(1);
      opacidade.setValue(1);
      setVisivel(true);
      Animated.parallel([
        // x anda em linha reta e y acelera: o caminho fica em arco.
        Animated.timing(x, { toValue: alvo.x - TAMANHO / 2, duration: DURACAO, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(y, { toValue: alvo.y - TAMANHO / 2, duration: DURACAO, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(escala, { toValue: 0.35, duration: DURACAO, useNativeDriver: true }),
        Animated.sequence([
          Animated.delay(DURACAO - 120),
          Animated.timing(opacidade, { toValue: 0, duration: 120, useNativeDriver: true }),
        ]),
      ]).start(() => setVisivel(false));
    },
    [alvo, escala, opacidade, x, y],
  );

  const medirCentro = useCallback(
    (ref: React.RefObject<View | null>) =>
      new Promise<Ponto | null>((resolve) => {
        const view = ref.current;
        if (!view) return resolve(null);
        view.measureInWindow((px, py, w, h) => resolve(w === 0 && h === 0 ? null : { x: px + w / 2, y: py + h / 2 }));
      }),
    [],
  );

  const valor = useMemo(() => ({ voar, medirCentro }), [voar, medirCentro]);

  return (
    <Ctx.Provider value={valor}>
      {children}
      {visivel ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.bolinha, { opacity: opacidade, transform: [{ translateX: x }, { translateY: y }, { scale: escala }] }]}
        />
      ) : null}
    </Ctx.Provider>
  );
}

const styles = StyleSheet.create({
  bolinha: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: TAMANHO,
    height: TAMANHO,
    borderRadius: TAMANHO / 2,
    backgroundColor: '#1E8E3E',
    borderWidth: 2,
    borderColor: '#ffffff',
    elevation: 20,
    zIndex: 1000,
  },
});
