import { File } from 'expo-file-system';

import { validarExportacion, type ResultadoValidacion } from '../db';

const TAMANO_MAXIMO = 20 * 1024 * 1024;

// null: se canceló. Sin filtro de tipo: no todas las apps marcan un .json como tal.
// No con expo-document-picker: Expo Go no deja leer su copia (expo/expo#54988).
export async function elegirExportacion(): Promise<ResultadoValidacion | null> {
  // Es el archivo del usuario, no una copia: solo se lee, nunca se borra.
  const { result: archivo } = await File.pickFileAsync({});
  if (!archivo) {
    return null;
  }
  if (archivo.size > TAMANO_MAXIMO) {
    return { ok: false, error: 'noValido' };
  }
  return validarExportacion(await archivo.text());
}
