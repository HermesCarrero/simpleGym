import type { EntrenamientoGuardado, Marca, Serie } from '../db';

// peso: el mayor del entrenamiento. kilos: suma de repeticiones × peso.
export type Medida = 'peso' | 'kilos' | 'repeticiones';
// momento: hora local en ms, solo para comparar y situar.
export type Punto = { marca: Marca; momento: number; valor: number };
export type MarcasEjercicio = { id: string; nombre: string; marcas: Marca[] };
export type Resumen = { entrenamientos: number; series: number; records: number };
export type Semana = { inicio: string; total: number };

export const DIAS_INICIAL = 90;
const DIA = 24 * 60 * 60 * 1000;

// La hora local se trata como si fuera UTC: así todos los días duran lo mismo.
function momentoDe(inicio: string): number {
  const [anio, mes, dia, hora = 0, minuto = 0, segundo = 0] = inicio.split(/\D/).map(Number);
  return Date.UTC(anio, mes - 1, dia, hora, minuto, segundo);
}

function diaDe(fecha: Date): number {
  return Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

// null: esa marca no sirve para esa medida. Un peso con 0 repeticiones no se ha levantado.
function valorDe(series: Serie[], medida: Medida): number | null {
  const valores = series.flatMap(({ repeticiones, peso }) => {
    if (medida === 'repeticiones') return repeticiones === null ? [] : [repeticiones];
    if (!peso || repeticiones === 0) return [];
    if (medida === 'peso') return [peso];
    return repeticiones === null ? [] : [repeticiones * peso];
  });
  if (valores.length === 0) return null;
  if (medida !== 'kilos') return Math.max(...valores);
  return Math.round(valores.reduce((suma, valor) => suma + valor, 0) * 100) / 100;
}

/** Del más antiguo al más reciente. `marcas` llega al revés, como en `listarMarcas`. */
export function puntosDe(marcas: Marca[], medida: Medida): Punto[] {
  return marcas
    .flatMap((marca) => {
      const valor = valorDe(marca.series, medida);
      return valor === null ? [] : [{ marca, momento: momentoDe(marca.inicio), valor }];
    })
    .reverse();
}

/** Las que tienen algo que enseñar, con la principal primero. */
export function medidasDe(marcas: Marca[]): Medida[] {
  const conPeso = puntosDe(marcas, 'peso').length;
  const medidas: Medida[] = [];
  if (conPeso > 0) medidas.push('peso');
  if (puntosDe(marcas, 'kilos').length > 0) medidas.push('kilos');
  // Unos días con peso y otros sin él, como unas dominadas con lastre: manda lo más habitual.
  if (conPeso < marcas.length && puntosDe(marcas, 'repeticiones').length > 0) {
    if (conPeso * 2 < marcas.length) medidas.unshift('repeticiones');
    else medidas.push('repeticiones');
  }
  return medidas;
}

/** El primero que alcanzó el valor más alto. */
export function recordDe(puntos: Punto[]): Punto | undefined {
  return puntos.reduce<Punto | undefined>(
    (mejor, punto) => (mejor && mejor.valor >= punto.valor ? mejor : punto),
    undefined
  );
}

/** Los de los últimos `dias`; null: todos. */
export function puntosDesde(puntos: Punto[], dias: number | null, hoy: Date): Punto[] {
  if (dias === null) return puntos;
  const limite = diaDe(hoy) - dias * DIA;
  return puntos.filter((punto) => punto.momento >= limite);
}

/** Valores redondos para el eje, de menor a mayor, que abarcan todos los puntos. */
export function escalaDe(valores: number[]): number[] {
  const menor = Math.min(...valores);
  const mayor = Math.max(...valores);
  const aproximado = Math.max((mayor - menor) / 3, 1);
  const potencia = 10 ** Math.floor(Math.log10(aproximado));
  const paso = [1, 2, 5, 10].map((n) => n * potencia).find((n) => n >= aproximado)!;
  const desde = Math.floor(menor / paso);
  const hasta = Math.max(Math.ceil(mayor / paso), desde + 1);
  return Array.from({ length: hasta - desde + 1 }, (_, i) => (desde + i) * paso);
}

export function marcasPorEjercicio(entrenamientos: EntrenamientoGuardado[]): MarcasEjercicio[] {
  const ejercicios = new Map<string, MarcasEjercicio>();
  for (const { id, inicio, ejercicios: hechos } of entrenamientos) {
    for (const { registradoId, nombre, series } of hechos) {
      const ejercicio = ejercicios.get(registradoId) ?? { id: registradoId, nombre, marcas: [] };
      ejercicio.marcas.push({ id, inicio, series });
      ejercicios.set(registradoId, ejercicio);
    }
  }
  return [...ejercicios.values()];
}

// La primera vez que se hace un ejercicio no es récord: no hay nada que superar.
function tieneRecord({ marcas }: MarcasEjercicio, mes: string): boolean {
  const [principal] = medidasDe(marcas);
  if (!principal) return false;
  let mejor: number | undefined;
  return puntosDe(marcas, principal).some(({ marca, valor }) => {
    const supera = mejor !== undefined && valor > mejor;
    mejor = Math.max(mejor ?? valor, valor);
    return supera && marca.inicio.startsWith(mes);
  });
}

/** Las cuentas del mes de `hoy`. */
export function resumenMes(entrenamientos: EntrenamientoGuardado[], hoy: Date): Resumen {
  const mes = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-`;
  const delMes = entrenamientos.filter(({ inicio }) => inicio.startsWith(mes));
  return {
    entrenamientos: delMes.length,
    series: delMes.flatMap(({ ejercicios }) => ejercicios.flatMap(({ series }) => series)).length,
    records: marcasPorEjercicio(entrenamientos).filter((e) => tieneRecord(e, mes)).length,
  };
}

/** Entrenamientos por semana, de lunes a domingo. La última es la de `hoy`. */
export function semanasDe(
  entrenamientos: EntrenamientoGuardado[],
  hoy: Date,
  cuantas = 8
): Semana[] {
  const lunes = diaDe(hoy) - ((hoy.getDay() + 6) % 7) * DIA;
  return Array.from({ length: cuantas }, (_, i) => {
    const desde = lunes - (cuantas - 1 - i) * 7 * DIA;
    const total = entrenamientos.filter(({ inicio }) => {
      const momento = momentoDe(inicio);
      return momento >= desde && momento < desde + 7 * DIA;
    }).length;
    return { inicio: new Date(desde).toISOString().slice(0, 10), total };
  });
}
