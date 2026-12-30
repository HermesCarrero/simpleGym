import type { Serie } from '../db';
import type { Medida } from '../lib/estadisticas';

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

// Con espacios que no se parten: una serie no se queda a medias al cambiar de línea.
/** "10 × 62,5"; sin peso "10 rep."; sin repeticiones "60 kg". */
export function textoSerie({ repeticiones, peso }: Pick<Serie, 'repeticiones' | 'peso'>): string {
  if (peso === null) return `${mostrarNumero(repeticiones)}\u00a0rep.`;
  if (repeticiones === null) return `${mostrarNumero(peso)}\u00a0kg`;
  return `${repeticiones}\u00a0×\u00a0${mostrarNumero(peso)}`;
}

export function textoSeries(series: Pick<Serie, 'repeticiones' | 'peso'>[]): string {
  return series.map(textoSerie).join(' · ');
}

/** 90 → "1:30". */
export function minutos(segundos: number): string {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
}

export function unidadDe(medida: Medida): string {
  return medida === 'repeticiones' ? 'rep.' : 'kg';
}

/** "52,5 kg" u "8 rep.". */
export function textoValor(valor: number, medida: Medida): string {
  return `${mostrarNumero(valor)} ${unidadDe(medida)}`;
}
