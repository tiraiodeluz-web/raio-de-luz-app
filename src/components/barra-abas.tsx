import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ALTURA_BARRA_ABAS } from '@/constants/barra-abas';
import { useAuth } from '@/lib/auth-context';
import { useItensCarrinho } from '@/lib/carrinho';
import { useRecursos20 } from '@/lib/versao-app';

type Aba = { titulo: string; icone: keyof typeof Ionicons.glyphMap; href: Href; so20?: boolean; carrinho?: boolean };

const ABAS: Aba[] = [
  { titulo: 'Início', icone: 'home-outline', href: '/(tabs)' },
  { titulo: 'Catálogos', icone: 'grid-outline', href: '/(tabs)/catalogos' },
  { titulo: 'RDL AI', icone: 'sparkles-outline', href: '/(tabs)/assistente', so20: true },
  { titulo: 'Carrinho', icone: 'cart-outline', href: '/(tabs)/carrinho', carrinho: true },
  { titulo: 'Conta', icone: 'person-outline', href: '/(tabs)/conta' },
];

// Cópia visual da barra de abas para as telas que ficam fora das abas
// (produto, categoria, busca...): assim a barra de baixo fica sempre fixa,
// como no Mercado Livre, e o carrinho está sempre à vista.
export function BarraAbas() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const recursos20 = useRecursos20();
  const { data: itens } = useItensCarrinho();
  const quantidade = session && itens ? itens.length : 0;

  return (
    <View style={[styles.barra, { paddingBottom: insets.bottom, height: ALTURA_BARRA_ABAS + insets.bottom }]}>
      {ABAS.filter((aba) => recursos20 || !aba.so20).map((aba) => (
        <Pressable key={aba.titulo} style={styles.aba} onPress={() => router.navigate(aba.href)} accessibilityRole="tab">
          <View>
            <Ionicons name={aba.icone} size={24} color="#9598A6" />
            {aba.carrinho && quantidade > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeTexto}>{quantidade}</Text>
              </View>
            ) : null}
          </View>
          <ThemedText style={styles.rotulo}>{aba.titulo}</ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', backgroundColor: '#ffffff', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#00000033' },
  aba: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  rotulo: { fontSize: 10, lineHeight: 12, color: '#9598A6' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: '#1E8E3E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTexto: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
});
