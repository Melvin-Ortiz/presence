import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button, ErrorText, Text } from '@/ui/components';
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

  return (
    <View style={styles.composer}>
      <TextInput
        value={body}
        onChangeText={setBody}
        placeholder={placeholder}
        placeholderTextColor={t.colors.subtle}
        selectionColor={t.colors.primary}
        accessibilityLabel={placeholder}
        multiline
        maxLength={4000}
        textAlignVertical="top"
        style={[
          styles.input,
          {
            color: t.colors.text,
            backgroundColor: t.colors.surfaceAlt,
            borderColor: t.colors.border,
          },
        ]}
      />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Button
        label={label}
        icon="send"
        pill
        disabled={!body.trim()}
        loading={busy}
        onPress={() => void send()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  bubble: { maxWidth: '88%', borderRadius: radius.lg, padding: spacing.sm + 2, gap: 2 },
  composer: { gap: spacing.sm, marginTop: spacing.md },
  input: {
    minHeight: 96,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm + 2,
    fontSize: 16,
  },
});
