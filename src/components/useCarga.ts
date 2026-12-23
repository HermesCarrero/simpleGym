import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** Lee al entrar en la pantalla y al volver a ella. `leer` debe ser estable. */
export function useCarga<T>(leer: () => Promise<T>) {
  const [datos, setDatos] = useState<T>();
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let vigente = true;
      setError(false);
      leer().then(
        (leido) => vigente && setDatos(() => leido),
        () => vigente && setError(true)
      );
      return () => {
        vigente = false;
      };
      // `intento` no se usa dentro: solo repite la lectura al reintentar.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leer, intento])
  );

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);
  return { datos, error, reintentar };
}
