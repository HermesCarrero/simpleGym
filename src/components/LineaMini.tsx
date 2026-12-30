import Svg, { Circle, Path } from 'react-native-svg';

import { medidas } from '../theme';
import { useTrazo } from './estilos';

const ANCHO = 76;
const LADO = 5;

/** La forma del progreso, sin ejes. Decorativa: el texto de al lado dice lo mismo. */
export function LineaMini({ valores, color }: { valores: number[]; color: string }) {
  const trazo = useTrazo(color);
  const menor = Math.min(...valores);
  const mayor = Math.max(...valores);
  const alto = medidas.lineaMini - 2 * LADO;
  const x = (i: number) => LADO + (i / (valores.length - 1)) * (ANCHO - 2 * LADO);
  const y = (valor: number) =>
    mayor === menor
      ? medidas.lineaMini / 2
      : LADO + alto - ((valor - menor) / (mayor - menor)) * alto;
  const ultimo = valores.length - 1;
  return (
    <Svg width={ANCHO} height={medidas.lineaMini}>
      <Path
        d={`M${valores.map((valor, i) => `${x(i)} ${y(valor)}`).join('L')}`}
        fill="none"
        stroke={trazo}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={x(ultimo)} cy={y(valores[ultimo])} r={4} fill={trazo} />
    </Svg>
  );
}
