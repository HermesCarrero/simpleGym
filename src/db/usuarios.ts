import { randomUUID } from 'expo-crypto';

import type { ColorUsuario } from '../theme';
import { enCola } from './conexion';
import { limpiarNombre, normalizarNombre } from './normalizar';

export type Usuario = { id: string; nombre: string; color: ColorUsuario };
// ultimoGuardado: inicio de su último entrenamiento guardado.
export type UsuarioConUltimo = Usuario & { ultimoGuardado: string | null };
export type DatosUsuario = { nombre: string; color: ColorUsuario };
export type ResultadoUsuario =
  | { ok: true; usuario: Usuario }
  | { ok: false; error: 'vacio' | 'repetido' };

export function listarUsuarios(): Promise<UsuarioConUltimo[]> {
  return enCola((db) =>
    db.getAllAsync<UsuarioConUltimo>(
      `SELECT id, nombre, color,
         (SELECT MAX(inicio) FROM entrenamiento
          WHERE usuario_id = usuario.id AND estado = 'guardado') AS ultimoGuardado
       FROM usuario ORDER BY nombre_normalizado`
    )
  );
}

export function obtenerUsuario(id: string): Promise<Usuario | null> {
  return enCola((db) =>
    db.getFirstAsync<Usuario>('SELECT id, nombre, color FROM usuario WHERE id = ?', id)
  );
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

export function crearUsuario(datos: DatosUsuario): Promise<ResultadoUsuario> {
  const usuario = { id: randomUUID(), nombre: limpiarNombre(datos.nombre), color: datos.color };
  return enCola((db) =>
    guardarNombre(usuario, (normalizado, ahora) =>
      db.runAsync(
        `INSERT INTO usuario (id, nombre, nombre_normalizado, color, ultimo_cambio)
         VALUES (?, ?, ?, ?, ?)`,
        usuario.id,
        usuario.nombre,
        normalizado,
        usuario.color,
        ahora
      )
    )
  );
}

export function editarUsuario(id: string, datos: DatosUsuario): Promise<ResultadoUsuario> {
  const usuario = { id, nombre: limpiarNombre(datos.nombre), color: datos.color };
  return enCola((db) =>
    guardarNombre(usuario, async (normalizado, ahora) => {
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
    })
  );
}

// Sus ejercicios, entrenamientos y series se borran en cascada.
export function borrarUsuario(id: string): Promise<void> {
  return enCola(async (db) => {
    await db.runAsync('DELETE FROM usuario WHERE id = ?', id);
  });
}

export function elegirUsuario(id: string): Promise<void> {
  return enCola(async (db) => {
    await db.runAsync(
      `INSERT INTO ajuste (clave, valor) VALUES ('ultimo_usuario', ?)
       ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor`,
      id
    );
  });
}

export function obtenerUltimoUsuario(): Promise<Usuario | null> {
  return enCola((db) =>
    db.getFirstAsync<Usuario>(
      `SELECT u.id, u.nombre, u.color FROM ajuste a
       JOIN usuario u ON u.id = a.valor
       WHERE a.clave = 'ultimo_usuario'`
    )
  );
}
