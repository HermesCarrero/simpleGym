import { randomUUID } from 'expo-crypto';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import type { ColorUsuario } from '../theme';
import { migrar } from './migraciones';
import { limpiarNombre, normalizarNombre } from './normalizar';

export type Usuario = { id: string; nombre: string; color: ColorUsuario };
export type DatosUsuario = { nombre: string; color: ColorUsuario };
export type ResultadoUsuario =
  | { ok: true; usuario: Usuario }
  | { ok: false; error: 'vacio' | 'repetido' };
// inicio: hora local 'YYYY-MM-DDTHH:mm:ss', sin zona.
export type EntrenamientoEnCurso = { id: string; inicio: string };

let conexion: Promise<SQLiteDatabase> | null = null;

async function abrir() {
  const db = await openDatabaseAsync('simplegym.db');
  // Migrar sin foreign_keys: rehacer una tabla con ellas activas borraría en cascada las que dependen de ella.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = OFF;');
  await migrar(db);
  await db.execAsync('PRAGMA foreign_keys = ON;');
  return db;
}

function baseDeDatos() {
  conexion ??= abrir().catch((error: unknown) => {
    conexion = null; // la siguiente llamada reintenta
    throw error;
  });
  return conexion;
}

export async function listarUsuarios(): Promise<Usuario[]> {
  const db = await baseDeDatos();
  return db.getAllAsync<Usuario>('SELECT id, nombre, color FROM usuario ORDER BY nombre_normalizado');
}

export async function obtenerUsuario(id: string): Promise<Usuario | null> {
  const db = await baseDeDatos();
  return db.getFirstAsync<Usuario>('SELECT id, nombre, color FROM usuario WHERE id = ?', id);
}

// El UNIQUE de nombre_normalizado decide si está repetido; cualquier otro fallo se propaga.
async function guardarNombre(
  usuario: Usuario,
  escribir: (normalizado: string, ahora: string) => Promise<unknown>
): Promise<ResultadoUsuario> {
  if (!usuario.nombre) {
    return { ok: false, error: 'vacio' };
  }
  try {
    await escribir(normalizarNombre(usuario.nombre), new Date().toISOString());
  } catch (error) {
    if (String(error).includes('UNIQUE constraint failed: usuario.nombre_normalizado')) {
      return { ok: false, error: 'repetido' };
    }
    throw error;
  }
  return { ok: true, usuario };
}

export async function crearUsuario(datos: DatosUsuario): Promise<ResultadoUsuario> {
  const db = await baseDeDatos();
  const usuario = { id: randomUUID(), nombre: limpiarNombre(datos.nombre), color: datos.color };
  return guardarNombre(usuario, (normalizado, ahora) =>
    db.runAsync(
      `INSERT INTO usuario (id, nombre, nombre_normalizado, color, ultimo_cambio)
       VALUES (?, ?, ?, ?, ?)`,
      usuario.id,
      usuario.nombre,
      normalizado,
      usuario.color,
      ahora
    )
  );
}

export async function editarUsuario(id: string, datos: DatosUsuario): Promise<ResultadoUsuario> {
  const db = await baseDeDatos();
  const usuario = { id, nombre: limpiarNombre(datos.nombre), color: datos.color };
  return guardarNombre(usuario, async (normalizado, ahora) => {
    const { changes } = await db.runAsync(
      `UPDATE usuario SET nombre = ?, nombre_normalizado = ?, color = ?, ultimo_cambio = ?
       WHERE id = ?`,
      usuario.nombre,
      normalizado,
      usuario.color,
      ahora,
      id
    );
    if (changes === 0) {
      throw new Error('El usuario no existe.');
    }
  });
}

// Sus ejercicios, entrenamientos y series se borran en cascada.
export async function borrarUsuario(id: string): Promise<void> {
  const db = await baseDeDatos();
  await db.runAsync('DELETE FROM usuario WHERE id = ?', id);
}

export async function elegirUsuario(id: string): Promise<void> {
  const db = await baseDeDatos();
  await db.runAsync(
    `INSERT INTO ajuste (clave, valor) VALUES ('ultimo_usuario', ?)
     ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor`,
    id
  );
}

export async function obtenerUltimoUsuario(): Promise<Usuario | null> {
  const db = await baseDeDatos();
  return db.getFirstAsync<Usuario>(
    `SELECT u.id, u.nombre, u.color FROM ajuste a
     JOIN usuario u ON u.id = a.valor
     WHERE a.clave = 'ultimo_usuario'`
  );
}

export async function obtenerEntrenamientoEnCurso(
  usuarioId: string
): Promise<EntrenamientoEnCurso | null> {
  const db = await baseDeDatos();
  return db.getFirstAsync<EntrenamientoEnCurso>(
    "SELECT id, inicio FROM entrenamiento WHERE usuario_id = ? AND estado = 'en_curso'",
    usuarioId
  );
}

// Si ya hay uno en curso, se conserva.
export async function crearEntrenamiento(usuarioId: string): Promise<void> {
  const db = await baseDeDatos();
  await db.runAsync(
    `INSERT INTO entrenamiento (id, usuario_id, inicio, estado)
     VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%S', 'now', 'localtime'), 'en_curso')
     ON CONFLICT (usuario_id) WHERE estado = 'en_curso' DO NOTHING`,
    randomUUID(),
    usuarioId
  );
}

// Sus ejercicios y series se borran en cascada.
export async function descartarEntrenamiento(usuarioId: string, id: string): Promise<void> {
  const db = await baseDeDatos();
  await db.runAsync(
    "DELETE FROM entrenamiento WHERE id = ? AND usuario_id = ? AND estado = 'en_curso'",
    id,
    usuarioId
  );
}
