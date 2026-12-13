// Illustrated chat wallpapers, light and dark. Ids match ARTS in backgrounds.ts.
export const BACKGROUND_ART: Readonly<Record<string, { light: number; dark: number }>> = {
  mapa: {
    light: require('../../../assets/images/chat-backgrounds/chat-bg-mapa.webp'),
    dark: require('../../../assets/images/chat-backgrounds/chat-bg-mapa-dark.webp'),
  },
  lugares: {
    light: require('../../../assets/images/chat-backgrounds/chat-bg-lugares.webp'),
    dark: require('../../../assets/images/chat-backgrounds/chat-bg-lugares-dark.webp'),
  },
  ondas: {
    light: require('../../../assets/images/chat-backgrounds/chat-bg-ondas.webp'),
    dark: require('../../../assets/images/chat-backgrounds/chat-bg-ondas-dark.webp'),
  },
  constelacion: {
    light: require('../../../assets/images/chat-backgrounds/chat-bg-constelacion.webp'),
    dark: require('../../../assets/images/chat-backgrounds/chat-bg-constelacion-dark.webp'),
  },
};
