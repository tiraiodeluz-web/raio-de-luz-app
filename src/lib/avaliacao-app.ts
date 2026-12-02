import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

const CHAVE = 'avaliacao-app:v1';
const DIAS_ENTRE_PEDIDOS_DE_NOTA = 45;
const ABERTURAS_MINIMAS = 3;

const ID_APP_STORE = '6835568843';
const PACOTE_ANDROID = 'com.raiodeluzreligiosos.loja';

type Estado = { aberturas: number; ultimoPedido: number | null; concluido: boolean };

async function ler(): Promise<Estado> {
  try {
    const bruto = await AsyncStorage.getItem(CHAVE);
    if (bruto) return { aberturas: 0, ultimoPedido: null, concluido: false, ...JSON.parse(bruto) };
  } catch {}
  return { aberturas: 0, ultimoPedido: null, concluido: false };
}

async function gravar(estado: Estado) {
  try {
    await AsyncStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch {}
}

// Conta uma abertura do app e diz se já é hora de pedir a nota: cliente com
// pelo menos 3 aberturas e 1 pedido feito, que ainda não avaliou e não foi
// perguntado nos últimos 45 dias.
export async function contarAberturaEDecidir(temPedido: boolean): Promise<boolean> {
  const estado = await ler();
  estado.aberturas += 1;
  await gravar(estado);
  if (estado.concluido || !temPedido || estado.aberturas < ABERTURAS_MINIMAS) return false;
  if (estado.ultimoPedido && Date.now() - estado.ultimoPedido < DIAS_ENTRE_PEDIDOS_DE_NOTA * 86400000) return false;
  return true;
}

// Teste manual (botão na Conta do admin): abre o cartão sem gravar nada.
const ouvintesTeste = new Set<() => void>();
export function pedirAvaliacaoDeTeste() {
  ouvintesTeste.forEach((f) => f());
}
export function aoPedirAvaliacaoDeTeste(f: () => void) {
  ouvintesTeste.add(f);
  return () => {
    ouvintesTeste.delete(f);
  };
}

export async function marcarPerguntado() {
  const estado = await ler();
  estado.ultimoPedido = Date.now();
  await gravar(estado);
}

export async function marcarConcluido() {
  const estado = await ler();
  estado.concluido = true;
  estado.ultimoPedido = Date.now();
  await gravar(estado);
}

export async function enviarAvaliacao(usuarioId: string, estrelas: number, comentario?: string) {
  await supabase.from('avaliacoes_app').insert({
    usuario_id: usuarioId,
    estrelas,
    comentario: comentario?.trim() || null,
    plataforma: Platform.OS,
  });
}

// Abre a página de avaliação da loja (iOS: App Store; Android: Play Store).
export async function abrirAvaliacaoNaLoja() {
  const destinos =
    Platform.OS === 'ios'
      ? [`itms-apps://apps.apple.com/app/id${ID_APP_STORE}?action=write-review`, `https://apps.apple.com/app/id${ID_APP_STORE}?action=write-review`]
      : [`market://details?id=${PACOTE_ANDROID}`, `https://play.google.com/store/apps/details?id=${PACOTE_ANDROID}`];
  for (const url of destinos) {
    try {
      await Linking.openURL(url);
      return;
    } catch {}
  }
}
