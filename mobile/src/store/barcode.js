// Read a product barcode from a photo (the phone's own camera app, through
// a file input), with the WebView's BarcodeDetector where it has one. No
// extra plugin and no camera permission: when the phone can't read codes,
// the number can be typed.
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

export function canScan() {
  return typeof window !== 'undefined' && 'BarcodeDetector' in window;
}

/** The digits of the first product barcode in the picture, or null. */
export async function readBarcode(file) {
  if (!canScan()) return null;
  const Detector = /** @type {any} */ (window).BarcodeDetector;
  let detector;
  try {
    const supported = await Detector.getSupportedFormats?.();
    detector = new Detector({ formats: Array.isArray(supported) ? FORMATS.filter((f) => supported.includes(f)) : FORMATS });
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
