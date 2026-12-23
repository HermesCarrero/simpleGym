import { Text, type StyleProp, type TextStyle } from 'react-native';

import { minutos } from './numeros';
import { useRestante } from './useRestante';

/** Cuenta atrás en texto; a cero desaparece. */
export function Cuenta({ fin, style }: { fin: number; style: StyleProp<TextStyle> }) {
  const restante = useRestante(fin);
  return restante > 0 ? <Text style={style}>{minutos(restante)}</Text> : null;
}
