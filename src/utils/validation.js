import {
  MAX_FILE_SIZE_BYTES,
  SUPPORTED_EXTENSIONS,
  SUPPORTED_MIME_TYPES,
} from './constants.js';
import { formatBytes } from './formatters.js';

/**
 * Validate file extension, MIME type, size, and basic magic-byte header.
 */
export async function validateUploadFile(file) {
  if (!file) {
    return { valid: false, error: 'No file provided.' };
  }

  const lowerName = (file.name || '').toLowerCase();
  const hasSupportedExt = SUPPORTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasSupportedMime = !file.type || SUPPORTED_MIME_TYPES.includes(file.type.toLowerCase());

  if (!hasSupportedExt || !hasSupportedMime) {
    return {
      valid: false,
      error: `Unsupported file format "${file.name}". Only PDF, JPG, JPEG, and PNG files are allowed.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `"${file.name}" is empty (0 bytes) and cannot be stored.`,
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" (${formatBytes(file.size)}) exceeds the ${formatBytes(
        MAX_FILE_SIZE_BYTES
      )} per-file safety limit.`,
    };
  }

  // Magic-byte signature verification
  try {
    const headerBuffer = await file.slice(0, 8).arrayBuffer();
    const bytes = new Uint8Array(headerBuffer);

    if (lowerName.endsWith('.pdf')) {
      const sig = String.fromCharCode(...bytes.slice(0, 5));
      if (sig !== '%PDF-') {
        return {
          valid: false,
          error: `"${file.name}" does not have a valid PDF signature (%PDF-).`,
        };
      }
    } else if (lowerName.endsWith('.png')) {
      const isPng =
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47;
      if (!isPng) {
        return {
          valid: false,
          error: `"${file.name}" is not a valid PNG image file.`,
        };
      }
    } else if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) {
      const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      if (!isJpeg) {
        return {
          valid: false,
          error: `"${file.name}" is not a valid JPEG image file.`,
        };
      }
    }
  } catch {
    return {
      valid: false,
      error: `Unable to read file bytes from "${file.name}".`,
    };
  }

  return { valid: true, error: null };
}

export function isValidIsoDateString(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (y < 1900 || y > 2150 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const test = new Date(y, m - 1, d);
  return (
    test.getFullYear() === y &&
    test.getMonth() === m - 1 &&
    test.getDate() === d
  );
}
