// Icon gallery for the design preview: every drawing in both families, at the real sizes.
import { ScrollView, View } from 'react-native';

import { GlassIcon, LineIcon, SHAPES, type ShapeKey } from '@/ui/icons';
import { Text } from '@/ui/components';
import { useTheme } from '@/ui/ThemeProvider';

const KEYS = Object.keys(SHAPES) as ShapeKey[];

export default function IconGallery() {
  const t = useTheme();
  return (
    <ScrollView
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={{ padding: 16, gap: 18 }}
    >
      <Text variant="title">Principal · cristal facetado</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
        {KEYS.map((k) => (
          <View key={k} style={{ alignItems: 'center', width: 84, gap: 4 }}>
            <GlassIcon shape={k} size={64} />
            <Text variant="caption" tone="muted">
              {k}
            </Text>
          </View>
        ))}
      </View>
      <Text variant="title">Secundaria · cristal lineal (28 y 20 px)</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
        {KEYS.map((k) => (
          <View key={k} style={{ alignItems: 'center', width: 84, gap: 6 }}>
            <LineIcon shape={k} size={44} />
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <LineIcon shape={k} size={28} />
              <LineIcon shape={k} size={20} />
              <LineIcon shape={k} size={20} color={t.colors.danger} />
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
