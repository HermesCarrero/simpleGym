import type { SQLiteDatabase } from 'expo-sqlite';

// Fechas en TEXT ISO: entrenamiento.inicio en hora local; usuario.ultimo_cambio en UTC.
// La posición en la lista es la versión. Una migración publicada no se edita: se añade otra.
const MIGRACIONES = [
  `
  CREATE TABLE usuario (
    id TEXT PRIMARY KEY NOT NULL,
    nombre TEXT NOT NULL,
    nombre_normalizado TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL, -- clave (azul, rojo, verde...), no hex
    descanso_segundos INTEGER NOT NULL DEFAULT 90,
    ultimo_cambio TEXT NOT NULL
  );

  CREATE TABLE ejercicio (
    id TEXT PRIMARY KEY NOT NULL,
    usuario_id TEXT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    nombre_normalizado TEXT NOT NULL,
    UNIQUE (usuario_id, nombre_normalizado)
  );

  CREATE TABLE entrenamiento (
    id TEXT PRIMARY KEY NOT NULL,
    usuario_id TEXT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    inicio TEXT NOT NULL,
    descanso_segundos INTEGER, -- NULL hasta que se guarda
    estado TEXT NOT NULL CHECK (estado IN ('en_curso', 'guardado'))
  );
  CREATE INDEX entrenamiento_usuario ON entrenamiento (usuario_id, inicio);
  CREATE UNIQUE INDEX entrenamiento_en_curso ON entrenamiento (usuario_id) WHERE estado = 'en_curso';

  CREATE TABLE entrenamiento_ejercicio (
    id TEXT PRIMARY KEY NOT NULL,
    entrenamiento_id TEXT NOT NULL REFERENCES entrenamiento(id) ON DELETE CASCADE,
    -- NO ACTION y no RESTRICT: así borrar un usuario puede borrar ambos lados en la misma sentencia
    ejercicio_id TEXT NOT NULL REFERENCES ejercicio(id),
    orden INTEGER NOT NULL
  );
  CREATE INDEX entrenamiento_ejercicio_entrenamiento ON entrenamiento_ejercicio (entrenamiento_id);
  CREATE INDEX entrenamiento_ejercicio_ejercicio ON entrenamiento_ejercicio (ejercicio_id);

  CREATE TABLE serie (
    id TEXT PRIMARY KEY NOT NULL,
    entrenamiento_ejercicio_id TEXT NOT NULL REFERENCES entrenamiento_ejercicio(id) ON DELETE CASCADE,
    numero INTEGER NOT NULL,
    repeticiones INTEGER,
    peso REAL
  );
  CREATE INDEX serie_entrenamiento_ejercicio ON serie (entrenamiento_ejercicio_id);

  CREATE TABLE ajuste (
    clave TEXT PRIMARY KEY NOT NULL,
    valor TEXT NOT NULL
  );
  `,
  // Descanso de cada usuario, en ms desde 1970. descanso_fin NULL = sin descanso.
  `
  ALTER TABLE usuario ADD COLUMN descanso_inicio INTEGER;
  ALTER TABLE usuario ADD COLUMN descanso_fin INTEGER;
  ALTER TABLE usuario ADD COLUMN descanso_ejercicio TEXT;
  `,
  // Clave del avatar (caballero, mago...). NULL = sin avatar.
  `
  ALTER TABLE usuario ADD COLUMN avatar TEXT;
  `,
];

export async function migrar(db: SQLiteDatabase): Promise<void> {
  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (!fila) {
    throw new Error('No se pudo leer la versión de la base de datos.');
  }
  if (fila.user_version > MIGRACIONES.length) {
    throw new Error('Los datos son de una versión más nueva de simpleGym. Actualiza la app.');
  }
  for (let version = fila.user_version; version < MIGRACIONES.length; version++) {
    // No la versión exclusiva: abre otra conexión sin foreign_keys.
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRACIONES[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
