// Ajustes de todo el móvil: no son de un usuario y no se exportan.
import { enCola } from './conexion';

export type Tema = 'auto' | 'light' | 'dark';

export function obtenerTema(): Promise<Tema> {
  return enCola(async (db) => {
    const fila = await db.getFirstAsync<{ valor: string }>(
      `SELECT valor FROM ajuste WHERE clave = 'tema'`
    );
    return fila?.valor === 'light' || fila?.valor === 'dark' ? fila.valor : 'auto';
  });
}

export function guardarTema(tema: Tema): Promise<void> {
  return enCola(async (db) => {
    await db.runAsync(
      `INSERT INTO ajuste (clave, valor) VALUES ('tema', ?)
       ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor`,
      tema
    );
  });
}

// Última vez que se buscó sola una versión nueva: fecha local AAAA-MM-DD.
export function obtenerUltimaComprobacion(): Promise<string | null> {
  return enCola(async (db) => {
    const fila = await db.getFirstAsync<{ valor: string }>(
      `SELECT valor FROM ajuste WHERE clave = 'comprobacion'`
    );
    return fila?.valor ?? null;
  });
}

export function guardarUltimaComprobacion(dia: string): Promise<void> {
  return enCola(async (db) => {
    await db.runAsync(
      `INSERT INTO ajuste (clave, valor) VALUES ('comprobacion', ?)
       ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor`,
      dia
    );
  });
}
