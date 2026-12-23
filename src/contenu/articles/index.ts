import type { ArticlePublic } from "@/lib/site/types";
import { CULTURES } from "./cultures";
import { GUIDES } from "./guides";
import { MARCHES } from "./marches";
import { METIERS } from "./metiers";

/** Les textes livrés avec le site. L'administration les importe, puis la base prend le relais. */
export const ARTICLES_LIVRES: ArticlePublic[] = [...GUIDES, ...MARCHES, ...CULTURES, ...METIERS];
