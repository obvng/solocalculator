export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;
export const MEDIA_MAX_PIXELS = 40_000_000;
export const MEDIA_MAX_AXIS = 12_000;
export const MEDIA_PROCESSING_VERSION = 1 as const;

export type ImageSecurityCode = "empty" | "too_large" | "unsupported" | "corrupt" | "dimensions" | "animated";
export type SanitizedImageMimeType = "image/jpeg" | "image/png" | "image/webp";
export type SanitizedImageExtension = "jpg" | "png" | "webp";

export interface SanitizedImage {
  bytes: Uint8Array;
  mimeType: SanitizedImageMimeType;
  extension: SanitizedImageExtension;
  width: number;
  height: number;
  byteSize: number;
  sha256: string;
  processingVersion: typeof MEDIA_PROCESSING_VERSION;
}

export class ImageSecurityError extends Error {
  constructor(readonly code: ImageSecurityCode) {
    super(code);
    this.name = "ImageSecurityError";
  }
}
