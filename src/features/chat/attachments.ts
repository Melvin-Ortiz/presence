// Videos and documents in chats (app 2.6.0). Pure rules: what may be sent, where it is stored
// and how it is described. The bucket and the database check the same limits
// (supabase/migrations/20261227000000_chat_video_files.sql). Unit-tested in attachments.test.ts.

/** The bucket's limit; also the most a document or a video may weigh. */
export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
/** The database accepts videos up to 5 minutes. */
export const MAX_VIDEO_MS = 5 * 60 * 1000;

export const VIDEO_TYPES = ['video/mp4', 'video/quicktime'] as const;

/** Documents the bucket accepts, with the extension they are stored under. */
export const DOCUMENT_TYPES: Record<string, string> = {
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/zip': 'zip',
};

const EXT_TO_TYPE: Record<string, string> = {
  ...Object.fromEntries(Object.entries(DOCUMENT_TYPES).map(([type, ext]) => [ext, type])),
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  m4v: 'video/mp4',
};

/** The file's type: the one the phone reports, or else guessed from its name. */
export function attachmentType(mimeType: string | null | undefined, name?: string | null) {
  const m = (mimeType ?? '').toLowerCase().split(';')[0].trim();
  if (m && m !== 'application/octet-stream') return m;
  const ext = (name ?? '').toLowerCase().split('.').pop() ?? '';
  return EXT_TO_TYPE[ext] ?? m;
}

export function isVideoType(type: string): boolean {
  return (VIDEO_TYPES as readonly string[]).includes(type);
}

export function isDocumentType(type: string): boolean {
  return type in DOCUMENT_TYPES;
}

/** Storage path: <conversation>/<sender>-<time>.<ext>, as the storage policies require. */
export function attachmentPath(
  conversationId: string,
  senderId: string,
  type: string,
  now: number,
): string {
  const ext = isVideoType(type)
    ? type === 'video/quicktime'
      ? 'mov'
      : 'mp4'
    : DOCUMENT_TYPES[type];
  return `${conversationId}/${senderId}-${now}.${ext ?? 'bin'}`;
}

/** Shown name of a document: no folders, no control characters, at most 200 characters. */
export function cleanFileName(name: string | null | undefined): string {
  const base = (name ?? '')
    .split(/[\\/]/)
    .pop()!
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
  if (!base) return 'Documento';
  if (base.length <= 200) return base;
  const dot = base.lastIndexOf('.');
  const ext = dot > 0 && base.length - dot <= 10 ? base.slice(dot) : '';
  return base.slice(0, 200 - ext.length - 1) + '…' + ext;
}

/** "820 KB", "3,4 MB" (Spanish decimal comma). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const mb = bytes / (1024 * 1024);
  return `${(mb < 10 ? mb.toFixed(1) : Math.round(mb).toString()).replace('.', ',')} MB`;
}

/** "0:42", "4:05". */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Short label of a document's kind for its bubble: "PDF", "Word", "Excel"… */
export function documentLabel(type: string, name?: string): string {
  const ext = DOCUMENT_TYPES[type] ?? (name ?? '').split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'PDF';
  if (ext === 'doc' || ext === 'docx') return 'Word';
  if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') return 'Excel';
  if (ext === 'ppt' || ext === 'pptx') return 'PowerPoint';
  if (ext === 'zip') return 'ZIP';
  if (ext === 'txt') return 'Texto';
  return 'Documento';
}

export type AttachmentError =
  'attachment_type_unsupported' | 'attachment_too_large' | 'attachment_empty' | 'video_too_long';

/** Why a file cannot be sent, or null when it can. */
export function attachmentProblem(
  kind: 'video' | 'file',
  type: string,
  bytes: number,
  durationMs?: number | null,
): AttachmentError | null {
  if (kind === 'video' ? !isVideoType(type) : !isDocumentType(type)) {
    return 'attachment_type_unsupported';
  }
  if (bytes <= 0) return 'attachment_empty';
  if (bytes > MAX_ATTACHMENT_BYTES) return 'attachment_too_large';
  if (kind === 'video' && (durationMs ?? 0) > MAX_VIDEO_MS + 999) return 'video_too_long';
  return null;
}
