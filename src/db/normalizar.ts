// Sin dependencias del móvil, para poder comprobarlo.

// De control, de ancho cero y de dirección del texto. El U+200D se queda: lo usan los emojis.
const INVISIBLES =
  /[\u0000-\u0008\u000e-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069]/g;

// Lo que se guarda: sin invisibles ni espacios en los extremos y con uno solo entre palabras.
export function limpiarNombre(nombre: string): string {
  return nombre.replace(INVISIBLES, '').trim().replace(/\s+/g, ' ');
}

// Para comparar: además sin mayúsculas ni tildes. La ñ se distingue de la n.
export function normalizarNombre(nombre: string): string {
  return limpiarNombre(nombre)
    .toLowerCase()
    .normalize('NFD')
    .replace(/(n\u0303)|[\u0300-\u036f]/g, '$1')
    .normalize('NFC');
}
