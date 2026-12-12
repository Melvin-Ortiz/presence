import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ErrorText, Icon, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import type { TicketMessage } from './model';

const when = (iso: string) =>
  new Date(iso).toLocaleString('es', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/** The conversation of a ticket. `me` is the side shown on the right. */
export function Thread({ messages, me }: { messages: TicketMessage[]; me: 'user' | 'staff' }) {
  const t = useTheme();
  return (
    <View style={styles.list}>
      {messages.map((m) => {
        const mine = m.author === me;
        return (
          <View
            key={m.id}
            style={[
              styles.bubble,
              mine
                ? { alignSelf: 'flex-end', backgroundColor: t.colors.bubbleMine }
                : {
                    alignSelf: 'flex-start',
                    backgroundColor: t.colors.surface,
                    borderColor: t.colors.border,
                    borderWidth: StyleSheet.hairlineWidth,
                  },
            ]}
          >
            <Text variant="caption" tone="subtle">
              {`${m.author === 'staff' ? 'Equipo de Presence' : me === 'staff' ? 'Persona' : 'Tú'} · ${when(m.created_at)}`}
            </Text>
            <Text>{m.body}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** Reply box. Clears itself when the reply is sent. */
export function Composer({
  placeholder,
  onSend,
  label = 'Responder',
}: {
  placeholder: string;
  onSend: (body: string) => Promise<void>;
  label?: string;
}) {
  const t = useTheme();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

  async function send() {
    if (!body.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await onSend(body);
      setBody('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar.');
    } finally {
      setBusy(false);
    }
  }

  const canSend = body.trim().length > 0 && !busy;
  return (
    <View style={styles.composer}>
      <View
        style={[
          styles.field,
          {
            backgroundColor: t.colors.surfaceAlt,
            borderColor: focused ? t.colors.primary : t.colors.border,
          },
        ]}
      >
        <TextInput
          value={body}
          onChangeText={setBody}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={t.colors.subtle}
          selectionColor={t.colors.primary}
          accessibilityLabel={placeholder}
          multiline
          maxLength={4000}
          textAlignVertical="top"
          style={[styles.input, { color: t.colors.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled: !canSend, busy }}
          disabled={!canSend}
          onPress={() => {
            haptics.tap();
            void send();
          }}
          style={({ pressed }) => [
            styles.send,
            {
              backgroundColor: canSend ? t.colors.primary : t.colors.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          {busy ? (
            <ActivityIndicator size="small" color={t.colors.onPrimary} />
          ) : (
            <Icon
              name="arrow-up"
              size={22}
              color={canSend ? t.colors.onPrimary : t.colors.subtle}
            />
          )}
        </Pressable>
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  bubble: { maxWidth: '88%', borderRadius: radius.lg, padding: spacing.sm + 2, gap: 2 },
  composer: { gap: spacing.sm, marginTop: spacing.md },
  field: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: radius.xl,
    borderWidth: 1,
    paddingLeft: spacing.sm + 4,
    paddingRight: spacing.xs + 2,
    paddingVertical: spacing.xs + 2,
    gap: spacing.xs,
  },
  input: { flex: 1, minHeight: 48, maxHeight: 160, paddingVertical: 10, fontSize: 16 },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
