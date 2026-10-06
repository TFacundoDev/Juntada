// Fija lo que el navegador del test no tiene (cámara, hoja nativa de compartir)
// para que cada captura no dependa de la máquina. Se importa primero en
// harness.tsx: QRDialog y ShareLinkDialog leen `navigator.share` al cargarse,
// así que asignarlo después no tendría efecto.
export const name = new URLSearchParams(location.search).get("c") ?? "";

// El navegador del test no tiene cámara ni hoja nativa de compartir: se fija
// qué ve cada caso para que la captura no dependa de la máquina.
const nav = navigator as unknown as Record<string, unknown>;
if (name === "qr-scan") {
  // La cámara "nunca responde": queda a la vista el visor, sin error.
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: () => new Promise(() => {}) }, configurable: true });
} else if (name === "qr-scan-error") {
  Object.defineProperty(navigator, "mediaDevices", { value: undefined, configurable: true });
}
nav.share = name.endsWith("-native") ? () => Promise.resolve() : undefined;
