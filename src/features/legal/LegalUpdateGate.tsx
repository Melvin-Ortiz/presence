// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Covers the app when a required legal document has a version the person has not accepted
// (new version, or an account from before acceptances were recorded). It never blocks on a
// failed or pending check: the app stays usable and the check runs again on the next launch.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { deleteAccount } from '@/features/account/api';
import { signOut } from '@/features/auth/api';
import { CopyrightFooter } from '@/legal/CopyrightFooter';
import { toUserMessage } from '@/lib/errors';
import { Button, ErrorText, GlyphIcon, Icon, Text } from '@/ui/components';
import { Tile } from '@/ui/depth';
import { haptics } from '@/ui/haptics';
import { Illustration } from '@/ui/Illustration';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { acceptDocuments, fetchAcceptances } from './api';
import { ConsentCheck } from './ConsentCheck';
import { missingAcceptances } from './model';

export const legalKeys = { acceptances: (userId: string) => ['legal', 'acceptances', userId] };

export function LegalUpdateGate({ userId }: { userId: string }) {
  const acceptances = useQuery({
    queryKey: legalKeys.acceptances(userId),
    queryFn: fetchAcceptances,
    staleTime: Infinity,
    retry: 1,
  });
  if (!acceptances.data) return null;
  const missing = missingAcceptances(acceptances.data);
  if (missing.length === 0) return null;
  return <Gate userId={userId} missing={missing} firstTime={acceptances.data.length === 0} />;
}

function Gate({
  userId,
  missing,
  firstTime,
}: {
  userId: string;
  missing: ReturnType<typeof missingAcceptances>;
  firstTime: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [checked, setChecked] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = useMutation({
    mutationFn: () => acceptDocuments(userId, missing),
    onSuccess: () => {
      haptics.success();
      return queryClient.invalidateQueries({ queryKey: legalKeys.acceptances(userId) });
    },
    onError: (e) => setError(toUserMessage(e)),
  });

  const onAccept = () => {
    if (!checked) {
      haptics.warning();
      setConsentError('Marca la casilla para continuar.');
      return;
    }
    setError(null);
    accept.mutate();
  };

  const onDelete = () => {
    Alert.alert(
      '¿Eliminar cuenta?',
      'Se borran tu perfil, ubicaciones y mensajes. Tus círculos siguen para los demás. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar cuenta',
          style: 'destructive',
          onPress: async () => {
            setLeaving(true);
            try {
              await deleteAccount();
            } catch (e) {
              setError(toUserMessage(e));
              setLeaving(false);
            }
          },
        },
      ],
    );
  };

  const busy = accept.isPending || leaving;

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.background }]}
      accessibilityViewIsModal
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg },
        ]}
      >
        <Illustration name="headerTerms" height={150} priority="high" />
        <View style={styles.head}>
          <Text variant="title" align="center" accessibilityRole="header">
            {firstTime ? 'Antes de seguir' : 'Actualizamos las reglas'}
          </Text>
          <Text tone="muted" align="center">
            {firstTime ? 'Acéptalos para usar Presence.' : 'Léelas y acéptalas para seguir.'}
          </Text>
        </View>

        <Tile flat style={styles.card}>
          {missing.map((d, i) => (
            <Pressable
              key={d.slug}
              accessibilityRole="link"
              accessibilityLabel={`Leer ${d.title}, versión ${d.version}`}
              onPress={() => {
                haptics.tap();
                router.push({ pathname: '/legal/[doc]', params: { doc: d.slug } });
              }}
              style={({ pressed }) => [
                styles.row,
                i > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: t.colors.border,
                },
                pressed && { backgroundColor: t.colors.surfaceAlt },
              ]}
            >
              <GlyphIcon
                name={d.icon}
                size={18}
                color={t.colors.primary}
                bg={t.colors.primarySoft}
                style={styles.rowIcon}
              />
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {d.title}
                </Text>
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {`Versión ${d.version} · Toca para leer`}
                </Text>
              </View>
              <Icon name="chevron-forward" size={16} color={t.colors.subtle} />
            </Pressable>
          ))}
        </Tile>

        <ConsentCheck
          documents={missing}
          checked={checked}
          onChange={(v) => {
            setChecked(v);
            if (v) setConsentError(null);
          }}
          error={consentError}
          disabled={busy}
        />
        <ErrorText>{error}</ErrorText>
        <Button
          label="Aceptar y continuar"
          icon="checkmark-circle-outline"
          loading={accept.isPending}
          disabled={leaving}
          onPress={onAccept}
        />

        <View style={styles.leave}>
          <Text variant="caption" tone="muted" align="center">
            ¿No estás de acuerdo?
          </Text>
          <View style={styles.leaveRow}>
            <Button
              label="Cerrar sesión"
              variant="ghost"
              size="sm"
              fullWidth={false}
              disabled={busy}
              onPress={() => {
                setLeaving(true);
                signOut().catch((e) => {
                  setError(toUserMessage(e));
                  setLeaving(false);
                });
              }}
            />
            <Button
              label="Eliminar cuenta"
              variant="ghost"
              size="sm"
              fullWidth={false}
              disabled={busy}
              onPress={onDelete}
            />
          </View>
        </View>

        <CopyrightFooter />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  head: { gap: spacing.xs },
  flex: { flex: 1, gap: 2 },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leave: { gap: spacing.xs, alignItems: 'center' },
  leaveRow: { flexDirection: 'row', gap: spacing.sm },
});
