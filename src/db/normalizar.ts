// Sin dependencias del móvil, para poder comprobarlo.

// Lo que se guarda: sin espacios en los extremos y con uno solo entre palabras.
export function limpiarNombre(nombre: string): string {
  return nombre.trim().replace(/\s+/g, ' ');
}

// Para comparar: además sin mayúsculas ni tildes. La ñ se distingue de la n.
export function normalizarNombre(nombre: string): string {
  return limpiarNombre(nombre)
    .toLowerCase()
    .normalize('NFD')
    .replace(/(n\u0303)|[\u0300-\u036f]/g, '$1')
    .normalize('NFC');
}
