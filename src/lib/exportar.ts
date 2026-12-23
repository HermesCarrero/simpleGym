import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { leerExportacion } from '../db';

const carpeta = () => new Directory(Paths.cache, 'exportar');

// Con la fecha local. Un nombre sin letras ni números latinos se omite.
function nombreDeArchivo(nombre: string, fecha: Date): string {
  const usuario = nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const dia = [fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate()]
    .map((parte) => String(parte).padStart(2, '0'))
    .join('-');
  return `${['simplegym', usuario, dia].filter(Boolean).join('-')}.json`;
}

export function borrarExportaciones(): void {
  const directorio = carpeta();
  if (directorio.exists) {
    directorio.delete();
  }
}

// Crea el archivo y abre el menú de compartir. No se borra al volver: la otra app puede seguir
// leyéndolo; se borra en la siguiente exportación.
export async function exportarDatos(usuarioId: string): Promise<void> {
  const datos = await leerExportacion(usuarioId);
  borrarExportaciones();
  const directorio = carpeta();
  directorio.create();
  const archivo = new File(directorio, nombreDeArchivo(datos.usuario.nombre, new Date()));
  await archivo.write(JSON.stringify(datos));
  await shareAsync(archivo.uri, { mimeType: 'application/json' });
}
