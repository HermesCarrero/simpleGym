import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { leerExportacion } from '../db';

const TIPO = 'application/json';
// Donde se abre la ventana de carpetas. Descargas no: desde Android 11 no deja elegirla entera.
const DOCUMENTOS =
  'content://com.android.externalstorage.documents/document/primary%3ADocuments';

const carpeta = () => new Directory(Paths.cache, 'exportar');

// Con la fecha local. Un nombre sin letras ni números latinos se omite.
export function nombreDeArchivo(nombre: string, fecha: Date, extension: string): string {
  const usuario = nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const dia = [fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate()]
    .map((parte) => String(parte).padStart(2, '0'))
    .join('-');
  return `${['simplegym', usuario, dia].filter(Boolean).join('-')}.${extension}`;
}

export function borrarExportaciones(): void {
  const directorio = carpeta();
  if (directorio.exists) {
    directorio.delete();
  }
}

// Crea el archivo y abre el menú de compartir. No se borra al volver: la otra app puede seguir
// leyéndolo; se borra en la siguiente exportación.
export async function compartir(
  nombre: string,
  tipo: string,
  contenido: string | Uint8Array
): Promise<void> {
  borrarExportaciones();
  const directorio = carpeta();
  directorio.create();
  const archivo = new File(directorio, nombre);
  await archivo.write(contenido);
  await shareAsync(archivo.uri, { mimeType: tipo });
}

// Abre la ventana de Android para elegir carpeta y crea ahí el archivo. false: se canceló.
export async function guardar(
  nombre: string,
  tipo: string,
  contenido: string | Uint8Array
): Promise<boolean> {
  let directorio: Directory;
  try {
    directorio = await Directory.pickDirectoryAsync(DOCUMENTOS);
  } catch (error) {
    if ((error as { code?: string }).code === 'ERR_PICKER_CANCELLED') {
      return false;
    }
    throw error;
  }
  // Si el nombre ya existe, Android le añade un número: no se pisa ninguna copia.
  const archivo = directorio.createFile(nombre, tipo);
  try {
    await archivo.write(contenido);
  } catch (error) {
    try {
      archivo.delete();
    } catch {
      // Queda a medias; el fallo se avisa igual.
    }
    throw error;
  }
  return true;
}

export async function compartirDatos(usuarioId: string): Promise<void> {
  const datos = await leerExportacion(usuarioId);
  const nombre = nombreDeArchivo(datos.usuario.nombre, new Date(), 'json');
  await compartir(nombre, TIPO, JSON.stringify(datos));
}

// false: se canceló.
export async function guardarEnMovil(usuarioId: string): Promise<boolean> {
  const datos = await leerExportacion(usuarioId);
  const nombre = nombreDeArchivo(datos.usuario.nombre, new Date(), 'json');
  return guardar(nombre, TIPO, JSON.stringify(datos));
}
