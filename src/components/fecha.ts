const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// `inicio` es hora local 'YYYY-MM-DDTHH:mm:ss'.
export function fecha(inicio: string) {
  const [anio, mes, dia] = inicio.slice(0, 10).split('-').map(Number);
  return `${dias[new Date(anio, mes - 1, dia).getDay()]} ${dia} ${meses[mes - 1]}`;
}
