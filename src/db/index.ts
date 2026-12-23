import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrar } from './migraciones';

let conexion: Promise<SQLiteDatabase> | null = null;

async function abrir() {
  const db = await openDatabaseAsync('simplegym.db');
  // Fuera de transacción: dentro, foreign_keys no tiene efecto.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrar(db);
  return db;
}

function baseDeDatos() {
  conexion ??= abrir().catch((error: unknown) => {
    conexion = null; // la siguiente llamada reintenta
    throw error;
  });
  return conexion;
}

// Provisional para comprobar que los datos se conservan; se quita en SG-02.
export async function registrarApertura(): Promise<number> {
  const db = await baseDeDatos();
  const fila = await db.getFirstAsync<{ valor: string }>(
    `INSERT INTO ajuste (clave, valor) VALUES (?, 1)
     ON CONFLICT (clave) DO UPDATE SET valor = valor + 1
     RETURNING valor`,
    'aperturas'
  );
  if (!fila) {
    throw new Error('No se pudo registrar la apertura.');
  }
  return Number(fila.valor);
}
