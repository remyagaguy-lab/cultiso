'use server';

import { lireReleves, type FiltresPrix } from '@/components/cours-des-prix/donneesPrix';
import type { PriceRecord } from '@/types/prices';

export async function getFilteredPrices(filters: FiltresPrix): Promise<{ data?: PriceRecord[]; error?: string }> {
  try {
    return { data: await lireReleves(filters, 500) };
  } catch (err) {
    console.error('Erreur lors de la lecture des prix:', err);
    return { error: 'Les prix ne sont pas disponibles pour le moment.' };
  }
}
