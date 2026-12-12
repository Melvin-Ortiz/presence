import {
  attachmentPath,
  attachmentProblem,
  attachmentType,
  cleanFileName,
  documentLabel,
  formatBytes,
  formatDuration,
  MAX_ATTACHMENT_BYTES,
  MAX_VIDEO_MS,
} from './attachments';

describe('attachmentType', () => {
  it('trusts the reported type and guesses from the name otherwise', () => {
    expect(attachmentType('application/pdf', 'a.pdf')).toBe('application/pdf');
    expect(attachmentType('VIDEO/MP4; codecs=avc1')).toBe('video/mp4');
    expect(attachmentType(null, 'Notas.DOCX')).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    expect(attachmentType('application/octet-stream', 'clip.mov')).toBe('video/quicktime');
    expect(attachmentType(undefined, 'raro.xyz')).toBe('');
  });
});

describe('attachmentPath', () => {
  it('stores in the chat folder, named after the sender', () => {
    expect(attachmentPath('c1', 'u1', 'video/mp4', 5)).toBe('c1/u1-5.mp4');
    expect(attachmentPath('c1', 'u1', 'video/quicktime', 5)).toBe('c1/u1-5.mov');
    expect(attachmentPath('c1', 'u1', 'application/pdf', 5)).toBe('c1/u1-5.pdf');
  });
});

describe('cleanFileName', () => {
  it('drops folders and control characters and keeps the extension when cutting', () => {
    expect(cleanFileName('/storage/emulated/0/Horario.pdf')).toBe('Horario.pdf');
    expect(cleanFileName('a\u0000b.txt')).toBe('ab.txt');
    expect(cleanFileName('   ')).toBe('Documento');
    const long = cleanFileName(`${'x'.repeat(300)}.pdf`);
    expect(long).toHaveLength(200);
    expect(long.endsWith('….pdf')).toBe(true);
  });
});

describe('formatBytes and formatDuration', () => {
  it('reads like the rest of the app', () => {
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(820 * 1024)).toBe('820 KB');
    expect(formatBytes(3.4 * 1024 * 1024)).toBe('3,4 MB');
    expect(formatBytes(24 * 1024 * 1024)).toBe('24 MB');
    expect(formatBytes(0)).toBe('');
    expect(formatDuration(42_000)).toBe('0:42');
    expect(formatDuration(245_000)).toBe('4:05');
  });
});

describe('documentLabel', () => {
  it('names the common kinds', () => {
    expect(documentLabel('application/pdf')).toBe('PDF');
    expect(documentLabel('application/msword')).toBe('Word');
    expect(documentLabel('text/csv')).toBe('Excel');
    expect(documentLabel('', 'x.unknown')).toBe('Documento');
  });
});

describe('attachmentProblem', () => {
  it('accepts allowed files within the limits', () => {
    expect(attachmentProblem('video', 'video/mp4', 1000, 30_000)).toBeNull();
    expect(attachmentProblem('file', 'application/pdf', 1000)).toBeNull();
  });

  it('rejects types, sizes and lengths the server would refuse', () => {
    expect(attachmentProblem('file', 'image/gif', 10)).toBe('attachment_type_unsupported');
    expect(attachmentProblem('video', 'application/pdf', 10)).toBe('attachment_type_unsupported');
    expect(attachmentProblem('file', 'application/pdf', 0)).toBe('attachment_empty');
    expect(attachmentProblem('file', 'application/pdf', MAX_ATTACHMENT_BYTES + 1)).toBe(
      'attachment_too_large',
    );
    expect(attachmentProblem('video', 'video/mp4', 10, MAX_VIDEO_MS + 5_000)).toBe(
      'video_too_long',
    );
  });
});
