import { StreamableFile } from '@nestjs/common';

export interface StreamableFileOptions {
  buffer: Buffer;
  contentType: string;
  fileName?: string;
  contentLength?: number;
  attachment?: boolean;
}

export function buildStreamableFile(
  options: StreamableFileOptions,
): StreamableFile {
  const dispositionType =
    options.attachment === false ? 'inline' : 'attachment';
  const safeName = options.fileName?.replace(/"/g, '');
  const disposition = safeName
    ? `${dispositionType}; filename="${safeName}"`
    : dispositionType;

  return new StreamableFile(options.buffer, {
    type: options.contentType,
    disposition,
    length: options.contentLength ?? options.buffer.length,
  });
}
