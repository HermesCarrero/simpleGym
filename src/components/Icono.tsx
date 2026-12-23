import Svg, { Path } from 'react-native-svg';

const trazos = {
  atras: 'M15 5l-7 7 7 7',
  mas: 'M12 5v14M5 12h14',
  cerrar: 'M6 6l12 12M18 6L6 18',
  lapiz: 'M4 20h4L19 9l-4-4L4 16v4z',
  marca: 'M5 12l5 5L20 7',
  papelera: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
};

export type NombreIcono = keyof typeof trazos;

export function Icono({ nombre, color }: { nombre: NombreIcono; color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d={trazos[nombre]}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
