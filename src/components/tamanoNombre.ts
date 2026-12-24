// Ancho medio de una letra de Barlow Condensed Bold respecto a su tamaño, con margen.
const ANCHO_LETRA = 0.53;

/**
 * Letra para que el nombre quepa en una línea, sin bajar del mínimo.
 * Se calcula aquí porque Android no aplica minimumFontScale.
 */
export function tamanoNombre(
  nombre: string,
  ancho: number,
  { maximo, minimo }: { maximo: number; minimo: number }
): number {
  return Math.max(minimo, Math.min(maximo, Math.floor(ancho / (nombre.length * ANCHO_LETRA))));
}
