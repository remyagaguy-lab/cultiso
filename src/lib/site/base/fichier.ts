/** Ce que l'administration peut envoyer. On regarde le contenu, pas le nom ni le type annoncé. */
export const PHOTO_MAX = 2_500_000;
export const PDF_MAX = 20_000_000;

export function reconnaitre(o: Uint8Array): { type: "photo" | "document"; mime: string; extension: string; max: number } | null {
  const debut = (i: number, n: number) => String.fromCharCode(...o.subarray(i, i + n));
  if (debut(0, 4) === "RIFF" && debut(8, 4) === "WEBP") return { type: "photo", mime: "image/webp", extension: "webp", max: PHOTO_MAX };
  if (debut(0, 5) === "%PDF-") return { type: "document", mime: "application/pdf", extension: "pdf", max: PDF_MAX };
  return null;
}
