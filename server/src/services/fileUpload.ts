import { Request, Response, NextFunction } from 'express';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'png', 'jpg', 'jpeg'];

export const safeFilename = (value: unknown): string =>
  String(value ?? '').split(/[\\/]/).pop()!.trim().slice(0, 255);

export const extensionOf = (filename: string): string => filename.split('.').pop()!.toLowerCase();

export const contentDisposition = (filename: string): string =>
  `attachment; filename="${filename.replace(/[^ -~]/g, '_')}"; `
  + `filename*=UTF-8''${encodeURIComponent(filename)}`;

export const uploadMimeType = (value: unknown): string =>
  String(value || 'application/octet-stream').slice(0, 150);

export const uploadProblem = (filename: string, content: unknown): string | null => {
  if (!filename) return 'A file name is required';
  if (!ALLOWED_EXTENSIONS.includes(extensionOf(filename))) {
    return `Allowed file types: ${ALLOWED_EXTENSIONS.join(', ')}`;
  }
  if (!Buffer.isBuffer(content) || content.length === 0) return 'The file is empty';
  return null;
};

export const fileTooLargeHandler = (err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if ((err as { type?: string }).type === 'entity.too.large') {
    return res.status(413).json({ error: 'The file is larger than 10 MB' });
  }
  next(err);
};
