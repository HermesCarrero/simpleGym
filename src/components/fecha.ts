const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const mesesEnteros = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function nombreMes(fecha: Date) {
  return mesesEnteros[fecha.getMonth()];
}

/** Día local 'AAAA-MM-DD'. */
export function hoyLocal() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// `inicio` es hora local 'YYYY-MM-DDTHH:mm:ss'.
export function partesFecha(inicio: string) {
  const [anio, mes, dia] = inicio.slice(0, 10).split('-').map(Number);
  return {
    diaSemana: dias[new Date(anio, mes - 1, dia).getDay()],
    dia,
    mes: meses[mes - 1],
    // Sin definir si es el año actual: no se muestra.
    anio: anio === new Date().getFullYear() ? undefined : anio,
  };
}

/** "16 dic", con el año si no es el actual. */
export function fechaCorta(inicio: string) {
  const { dia, mes, anio } = partesFecha(inicio);
  return `${dia} ${mes}${anio ? ` ${anio}` : ''}`;
}

/** "Lunes 21 dic", con el año si no es el actual. */
export function fecha(inicio: string) {
  return `${partesFecha(inicio).diaSemana} ${fechaCorta(inicio)}`;
}
