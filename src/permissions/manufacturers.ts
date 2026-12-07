// Extra battery steps per Android manufacturer (docs/03-permisos.md, "Extra por fabricante").
// The app detects the manufacturer and shows only its steps.

export type ManufacturerId =
  'samsung' | 'xiaomi' | 'motorola' | 'huawei' | 'oneplus' | 'pixel' | 'other';

export type ManufacturerGuide = { id: ManufacturerId; name: string; steps: string[] };

export const MANUFACTURER_GUIDES: Record<ManufacturerId, ManufacturerGuide> = {
  samsung: {
    id: 'samsung',
    name: 'Samsung',
    steps: [
      'Ajustes > Batería > Límites de uso en segundo plano: quita Presence de "Apps en suspensión" y "Apps en suspensión profunda".',
      'Ajustes > Aplicaciones > Presence > Batería: elige "Sin restricciones".',
    ],
  },
  xiaomi: {
    id: 'xiaomi',
    name: 'Xiaomi, Redmi o POCO',
    steps: [
      'Ajustes > Aplicaciones > Presence: activa "Inicio automático".',
      'En la misma pantalla, Ahorro de batería: elige "Sin restricciones".',
      'En Recientes, mantén pulsada Presence y toca el candado para que no se cierre.',
    ],
  },
  motorola: {
    id: 'motorola',
    name: 'Motorola',
    steps: ['Ajustes > Aplicaciones > Presence > Batería de la app: elige "Sin restricciones".'],
  },
  huawei: {
    id: 'huawei',
    name: 'Huawei u Honor',
    steps: [
      'Ajustes > Batería > Inicio de aplicaciones: busca Presence, desactiva "Administrar automáticamente" y deja activados "Inicio automático", "Inicio secundario" y "Ejecutar en segundo plano".',
    ],
  },
  oneplus: {
    id: 'oneplus',
    name: 'OnePlus u OPPO',
    steps: [
      'Ajustes > Aplicaciones > Presence > Uso de la batería: activa "Permitir actividad en segundo plano" e "Inicio automático".',
      'En Recientes, mantén pulsada Presence y elige "Bloquear".',
    ],
  },
  pixel: {
    id: 'pixel',
    name: 'Google Pixel',
    steps: ['Ajustes > Aplicaciones > Presence > Uso de la batería: elige "Sin restricciones".'],
  },
  other: {
    id: 'other',
    name: 'tu teléfono',
    steps: [
      'Ajustes > Aplicaciones > Presence > Batería: elige "Sin restricciones" o "No optimizar".',
    ],
  },
};

/** Maps expo-device `manufacturer` (e.g. "samsung", "Xiaomi", "Google") to a guide. */
export function detectManufacturer(manufacturer: string | null | undefined): ManufacturerId {
  const m = (manufacturer ?? '').trim().toLowerCase();
  if (m.includes('samsung')) return 'samsung';
  if (['xiaomi', 'redmi', 'poco'].some((b) => m.includes(b))) return 'xiaomi';
  if (m.includes('motorola') || m === 'moto') return 'motorola';
  if (m.includes('huawei') || m.includes('honor')) return 'huawei';
  if (m.includes('oneplus') || m.includes('oppo')) return 'oneplus';
  if (m === 'google') return 'pixel';
  return 'other';
}
