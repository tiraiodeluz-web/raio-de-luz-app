import { Image } from 'expo-image';

// Pré-carrega fotos no cache do aparelho, de forma segura.
//
// Por que não chamar Image.prefetch(lista) direto: no Android, com várias fotos de uma vez
// (e a mesma foto pedida em vários lugares ao mesmo tempo), o módulo nativo do expo-image
// pode concluir a mesma chamada duas vezes e derrubar a tela com
// "JavaCallback was already settled. Cannot invoke it again". Aqui cada foto é pedida
// UMA vez (lembramos as já pedidas), uma chamada por foto, poucas ao mesmo tempo, e
// qualquer erro é engolido: pré-carregar é só um bônus e nunca pode quebrar a tela.
const jaPedidas = new Set<string>();
const fila: string[] = [];
let rodando = false;
const SIMULTANEAS = 3;

async function processar() {
  if (rodando) return;
  rodando = true;
  try {
    while (fila.length > 0) {
      const lote = fila.splice(0, SIMULTANEAS);
      await Promise.all(
        lote.map(async (url) => {
          try {
            await Image.prefetch(url, 'memory-disk');
          } catch {
            // foto fora do ar ou sem rede: o <Image> tenta de novo quando for mostrar
          }
        }),
      );
    }
  } finally {
    rodando = false;
  }
}

export function prefetchImagens(urls: (string | undefined | null)[]) {
  try {
    for (const url of urls) {
      if (!url || jaPedidas.has(url)) continue;
      jaPedidas.add(url);
      fila.push(url);
    }
    void processar();
  } catch {
    // nunca derruba a tela
  }
}
