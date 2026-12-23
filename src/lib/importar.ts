import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';

import { validarExportacion, type ResultadoValidacion } from '../db';

const TAMANO_MAXIMO = 20 * 1024 * 1024;

// null: se canceló. Sin filtro de tipo: no todas las apps marcan un .json como tal.
export async function elegirExportacion(): Promise<ResultadoValidacion | null> {
  const eleccion = await getDocumentAsync();
  if (eleccion.canceled) {
    return null;
  }
  // La copia en la caché de la app.
  const copia = new File(eleccion.assets[0].uri);
  try {
    if (copia.size > TAMANO_MAXIMO) {
      return { ok: false, error: 'noValido' };
    }
    return validarExportacion(await copia.text());
  } finally {
    try {
      copia.delete();
    } catch {
      // Queda en la caché; no es motivo para fallar.
    }
  }
}
