import { Platform } from 'react-native';

// Altura da barra de abas (sem a área segura de baixo). Usada pela barra fixa
// das telas fora das abas e pela animação "voar pro carrinho", que mira no
// ícone do carrinho dessa barra.
export const ALTURA_BARRA_ABAS = Platform.select({ ios: 49, default: 56 });
