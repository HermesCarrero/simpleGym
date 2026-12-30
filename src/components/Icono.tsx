import Svg, { Path } from 'react-native-svg';

const trazos = {
  atras: 'M15 5l-7 7 7 7',
  mas: 'M12 5v14M5 12h14',
  cerrar: 'M6 6l12 12M18 6L6 18',
  exportar: 'M12 15V4M8 8l4-4 4 4M5 14v6h14v-6',
  importar: 'M12 4v11M8 11l4 4 4-4M5 14v6h14v-6',
  lapiz: 'M4 20h4L19 9l-4-4L4 16v4z',
  marca: 'M5 12l5 5L20 7',
  pesa: 'M3 10v4M6 7v10M6 12h12M18 7v10M21 10v4',
  papelera: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  reloj: 'M12 8v5l3 2M9 2h6M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  siguiente: 'M9 5l7 7-7 7',
  grafica: 'M4 4v16h16M8 15l4-5 3 3 5-7',
  ajustes: 'M4 7h10M18 7h2M16 5v4M4 17h4M12 17h8M10 15v4',
  usuarios:
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7M18 15a7 7 0 0 1 4 6',
};

export type NombreIcono = keyof typeof trazos;

type Props = { nombre: NombreIcono; color: string; tamano?: number };

export function Icono({ nombre, color, tamano = 24 }: Props) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 24 24" fill="none">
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
