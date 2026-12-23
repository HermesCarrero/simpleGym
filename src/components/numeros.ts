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
