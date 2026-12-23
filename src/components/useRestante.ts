import { useEffect, useState } from 'react';

const segundosHasta = (fin: number) => Math.max(0, Math.ceil((fin - Date.now()) / 1000));

/** Segundos que faltan hasta `fin` (ms). Se recalcula contra el reloj: no es un contador. */
export function useRestante(fin: number) {
  const [, setRestante] = useState(() => segundosHasta(fin));
  useEffect(() => {
    const intervalo = setInterval(() => setRestante(segundosHasta(fin)), 250);
    return () => clearInterval(intervalo);
  }, [fin]);
  return segundosHasta(fin);
}
