export type AttachmentReadErrorCode =
  | 'unsupported'
  | 'encrypted'
  | 'unreadable'
  | 'too_large'
  | 'too_many_pages'
  | 'no_text'
  | 'ocr_failed'
  | 'ocr_needs_account'
  | 'ocr_limit'
  | 'attachment_tool_not_allowed'
  | 'cancelled';

export class AttachmentReadError extends Error {
  constructor(public readonly code: AttachmentReadErrorCode) {
    super(code);
    this.name = 'AttachmentReadError';
  }
}

export interface PdfPageSource {
  getText(): Promise<string>;
  renderJpeg(): Promise<string>;
}

export interface PdfSource {
  numPages: number;
  maxPages: number;
  page(pageNumber: number): Promise<PdfPageSource>;
  destroy(): void;
}

export type PdfLoader = (data: ArrayBuffer) => Promise<PdfSource>;
