/** Texte comparé sans accents ni majuscules : « elevage » trouve « Élevage ». */
export const plier = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").toLowerCase();
