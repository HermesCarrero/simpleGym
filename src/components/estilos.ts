import { StyleSheet, useColorScheme } from 'react-native';

import { paletas, type Paleta } from '../theme';

export function useModo() {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

export function useColores(): Paleta {
  return paletas[useModo()];
}

/** Color de las gráficas: el del usuario, salvo en oscuro, donde no contrasta con el fondo. */
export function useTrazo(color: string) {
  const colores = useColores();
  return useModo() === 'dark' ? colores.tinta : color;
}

// El tipo de una hoja no se exporta: se toma de `StyleSheet.create`.
type Hoja = Parameters<typeof StyleSheet.create>[0];

/** Como `StyleSheet.create`, con una hoja por modo que se crea una sola vez. */
export function crearEstilos<T extends Hoja>(crear: (colores: Paleta) => T & Hoja) {
  const hojas: { light?: Readonly<T>; dark?: Readonly<T> } = {};
  return function useStyles(): Readonly<T> {
    const modo = useModo();
    return (hojas[modo] ??= StyleSheet.create(crear(paletas[modo])));
  };
}
