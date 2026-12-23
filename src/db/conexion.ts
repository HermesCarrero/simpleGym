import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrar } from './migraciones';

let conexion: Promise<SQLiteDatabase> | null = null;
let cola: Promise<unknown> = Promise.resolve();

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

// Los cambios en los datos de un usuario que se exportan actualizan su fecha.
export async function marcarCambio(db: SQLiteDatabase, usuarioId: string): Promise<void> {
  await db.runAsync(
    'UPDATE usuario SET ultimo_cambio = ? WHERE id = ?',
    new Date().toISOString(),
    usuarioId
  );
}

export async function quitarDescanso(db: SQLiteDatabase, usuarioId: string): Promise<void> {
  await db.runAsync(
    `UPDATE usuario SET descanso_inicio = NULL, descanso_fin = NULL, descanso_ejercicio = NULL
     WHERE id = ?`,
    usuarioId
  );
}

// Toda lectura y escritura pasa por aquí, de una en una y en orden de llamada: así ninguna consulta
// ajena entra en una transacción. No se anida: la tarea interior esperaría a la exterior para siempre.
export function enCola<T>(tarea: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
  const turno = cola.then(async () => tarea(await baseDeDatos()));
  cola = turno.catch(() => {}); // un fallo llega a quien llamó y no bloquea a los siguientes
  return turno;
}
