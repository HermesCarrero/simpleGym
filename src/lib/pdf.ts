import { File } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';

import { partesFecha } from '../components/fecha';
import { minutos, mostrarNumero } from '../components/numeros';
import type { EntrenamientoGuardado, Usuario } from '../db';
import { coloresUsuario, paletas } from '../theme';
import { compartir, guardar, nombreDeArchivo } from './exportar';

const TIPO = 'application/pdf';

const ENTIDADES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapar = (texto: string) => texto.replace(/[&<>"']/g, (letra) => ENTIDADES[letra]);

function html(usuario: Usuario, entrenamiento: EntrenamientoGuardado): string {
  const color = coloresUsuario[usuario.color];
  const { diaSemana, dia, mes } = partesFecha(entrenamiento.inicio);
  const ejercicios = entrenamiento.ejercicios.map(({ nombre, series }) => {
    const filas = series.map(
      ({ numero, repeticiones, peso }) => `<tr>
<td>${numero}</td>
<td>${repeticiones === null ? '–' : mostrarNumero(repeticiones)}</td>
<td>${peso === null ? 'Sin peso' : mostrarNumero(peso)}</td>
</tr>`
    );
    return `<table>
<thead>
<tr><th class="ejercicio" colspan="3">${escapar(nombre)}</th></tr>
<tr><th>Serie</th><th>Repeticiones</th><th>Peso (kg)</th></tr>
</thead>
<tbody>${filas.join('')}</tbody>
</table>`;
  });
  // El nombre del ejercicio va en thead: si la tabla pasa de una página, se repite.
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<style>
@page { margin: 40px; }
body { margin: 0; font-family: sans-serif; font-size: 12pt; color: ${paletas.light.tinta}; overflow-wrap: anywhere; }
h1 { margin: 0; font-size: 24pt; color: ${color}; }
header { padding-bottom: 8px; border-bottom: 3px solid ${color}; }
p { margin: 4px 0 0; }
table { width: 100%; margin-top: 20px; border-collapse: collapse; table-layout: fixed; break-inside: avoid; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th, td { padding: 5px 4px; text-align: left; border-bottom: 1px solid ${paletas.light.linea}; }
th { font-size: 10pt; color: ${paletas.light.textoSuave}; }
th.ejercicio { font-size: 15pt; color: ${color}; border-bottom: 2px solid ${color}; }
footer { margin-top: 24px; font-size: 9pt; text-align: right; color: ${paletas.light.textoSuave}; }
</style>
</head>
<body>
<header>
<h1>${escapar(usuario.nombre)}</h1>
<p>${diaSemana} ${dia} ${mes} ${entrenamiento.inicio.slice(0, 4)}</p>
<p>Descanso entre series: ${minutos(entrenamiento.descansoSegundos)}</p>
</header>
${ejercicios.join('\n')}
<footer>simpleGym</footer>
</body>
</html>`;
}

async function crearPdf(usuario: Usuario, entrenamiento: EntrenamientoGuardado) {
  // A4 en puntos.
  const { uri } = await printToFileAsync({
    html: html(usuario, entrenamiento),
    width: 595,
    height: 842,
  });
  const temporal = new File(uri);
  try {
    return {
      nombre: nombreDeArchivo(usuario.nombre, new Date(entrenamiento.inicio), 'pdf'),
      contenido: await temporal.bytes(),
    };
  } finally {
    temporal.delete();
  }
}

export async function compartirPdf(
  usuario: Usuario,
  entrenamiento: EntrenamientoGuardado
): Promise<void> {
  const { nombre, contenido } = await crearPdf(usuario, entrenamiento);
  await compartir(nombre, TIPO, contenido);
}

// false: se canceló.
export async function guardarPdf(
  usuario: Usuario,
  entrenamiento: EntrenamientoGuardado
): Promise<boolean> {
  const { nombre, contenido } = await crearPdf(usuario, entrenamiento);
  return guardar(nombre, TIPO, contenido);
}
