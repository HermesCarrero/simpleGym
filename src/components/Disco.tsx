import Svg, { Circle } from 'react-native-svg';

import { colores } from '../theme';

/** Disco de pesas decorativo. */
export function Disco({ tamano }: { tamano: number }) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 200 200">
      <Circle cx={100} cy={100} r={98} fill={colores.fondo} fillOpacity={0.14} />
      <Circle
        cx={100}
        cy={100}
        r={80}
        fill="none"
        stroke={colores.fondo}
        strokeOpacity={0.35}
        strokeWidth={5}
      />
      <Circle cx={100} cy={100} r={42} fill={colores.fondo} fillOpacity={0.2} />
      <Circle cx={100} cy={100} r={24} fill={colores.discoCentro} />
      <Circle cx={100} cy={100} r={13} fill={colores.tinta} />
    </Svg>
  );
}
