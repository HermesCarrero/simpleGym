import type { Serie } from '../db';

// Texto de un campo a número. undefined: pulsación no válida; null: campo vacío.

export function leerRepeticiones(texto: string): number | null | undefined {
  if (!/^\d{0,3}$/.test(texto)) return undefined;
  return texto === '' ? null : Number(texto);
}

export function leerPeso(texto: string): number | null | undefined {
  if (!/^\d{0,4}([.,]\d{0,2})?$/.test(texto)) return undefined;
  if (!/\d/.test(texto)) return null;
  const peso = Number(texto.replace(',', '.'));
  return peso <= 9999 ? peso : undefined;
}

export function mostrarNumero(numero: number | null): string {
  return numero === null ? '' : String(numero).replace('.', ',');
}

/** "10 × 62,5"; sin peso "10 rep."; sin repeticiones "60 kg". */
export function textoSerie({ repeticiones, peso }: Pick<Serie, 'repeticiones' | 'peso'>): string {
  if (peso === null) return `${mostrarNumero(repeticiones)} rep.`;
  if (repeticiones === null) return `${mostrarNumero(peso)} kg`;
  return `${repeticiones} × ${mostrarNumero(peso)}`;
}

export function textoSeries(series: Pick<Serie, 'repeticiones' | 'peso'>[]): string {
  return series.map(textoSerie).join(' · ');
}

/** 90 → "1:30". */
export function minutos(segundos: number): string {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
}
