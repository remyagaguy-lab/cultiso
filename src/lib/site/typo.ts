/** Typographie française : l'espace devant ? ! : ; % et dans les guillemets ou les grands nombres ne se coupe jamais. */
export const fr = (texte: string): string =>
  texte.replace(/ ([?!:;»%])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) (?=\d{3}(\D|$))/g, "$1\u00a0").replace(/(\d) (FCFA|kg|ha|km|mm)\b/g, "$1\u00a0$2");
