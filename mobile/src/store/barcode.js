// Read a product barcode from a photo (the phone's own camera app, through
// a file input), with the WebView's BarcodeDetector where it has one. No
// extra plugin and no camera permission: when the phone can't read codes,
// the number can be typed.
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

const hasDetector = () => typeof window !== 'undefined' && 'BarcodeDetector' in window;
let formats = null;

/** The product formats this phone can read ([] when none): the Scan button
 * shows only when there is at least one. */
export async function scanFormats() {
  if (!hasDetector()) return [];
  if (!formats) {
    try {
      const supported = await /** @type {any} */ (window).BarcodeDetector.getSupportedFormats?.();
      formats = Array.isArray(supported) ? FORMATS.filter((f) => supported.includes(f)) : FORMATS;
    } catch {
      formats = [];
    }
  }
  return formats;
}

/** The digits of the first product barcode in the picture, or null. */
export async function readBarcode(file) {
  const list = await scanFormats();
  if (!list.length) return null;
  let detector;
  try {
    detector = new (/** @type {any} */ (window).BarcodeDetector)({ formats: list });
  } catch {
    return null;
  }
  const bitmap = await createImageBitmap(file);
  try {
    const found = await detector.detect(bitmap);
    return found.find((b) => /^\d{6,14}$/.test(b.rawValue))?.rawValue ?? null;
  } catch {
    return null;
  } finally {
    bitmap.close?.();
  }
}
