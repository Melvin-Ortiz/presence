// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// "Descargar" for legal documents: on the web the browser saves a .md file; on the phone the
// system share sheet opens with the Markdown text, so it can be saved to Files, Drive or sent.
// Uses no native module, so it ships as an over-the-air update.
import { Platform, Share } from 'react-native';

export type DownloadResult = 'saved' | 'shared' | 'dismissed';

export async function downloadMarkdown(fileName: string, title: string, markdown: string) {
  if (Platform.OS === 'web') {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'saved' satisfies DownloadResult;
  }
  const result = await Share.share(
    { title, message: markdown },
    { subject: title, dialogTitle: title },
  );
  return (
    result.action === Share.dismissedAction ? 'dismissed' : 'shared'
  ) satisfies DownloadResult;
}
