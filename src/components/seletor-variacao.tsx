import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BrandColors, Spacing } from '@/constants/theme';
import { formatarReais, precoExibido } from '@/lib/formatacao';
import type { VariacaoProduto } from '@/lib/produtos';

type Props = {
  variacoes: VariacaoProduto[];
  selecionada: VariacaoProduto | null;
  onSelecionar: (variacao: VariacaoProduto) => void;
};

// Botões de tamanho/modelo ("Pequeno", "Médio", "Grande"...), cada um com o preço.
export function SeletorVariacao({ variacoes, selecionada, onSelecionar }: Props) {
  if (variacoes.length === 0) return null;
  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">Opção: {selecionada?.rotulo ?? '—'}</ThemedText>
      <View style={styles.lista}>
        {variacoes.map((v) => {
          const ativa = v.id === selecionada?.id;
          return (
            <Pressable
              key={v.id}
              onPress={() => onSelecionar(v)}
              style={[styles.opcao, ativa && styles.opcaoAtiva]}
              accessibilityRole="button"
              accessibilityState={{ selected: ativa }}>
              <ThemedText type="smallBold" style={ativa ? styles.rotuloAtivo : styles.rotulo}>
                {v.rotulo}
              </ThemedText>
              <ThemedText type="small" style={ativa ? styles.precoAtivo : styles.preco}>
                {formatarReais(precoExibido(v.preco, v.preco_promocional))}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  lista: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  opcao: {
    minWidth: 88,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E6EC',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  opcaoAtiva: { borderColor: BrandColors.fundoEscuro, backgroundColor: BrandColors.fundoEscuro },
  rotulo: { color: BrandColors.fundoEscuro, textAlign: 'center' },
  rotuloAtivo: { color: '#ffffff', textAlign: 'center' },
  preco: { color: '#60646C' },
  precoAtivo: { color: '#ffffffcc' },
});
