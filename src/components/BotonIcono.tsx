import { Pressable, StyleSheet } from 'react-native';

import { medidas } from '../theme';
import { useColores } from './estilos';
import { Icono, type NombreIcono } from './Icono';

type Props = {
  icono: NombreIcono;
  etiqueta: string;
  onPress: () => void;
  color?: string;
};

export function BotonIcono({ icono, etiqueta, onPress, color }: Props) {
  const colores = useColores();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      onPress={onPress}
      style={({ pressed }) => [styles.boton, pressed && styles.pulsado]}
    >
      <Icono nombre={icono} color={color ?? colores.tinta} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    width: medidas.zonaTactil,
    height: medidas.zonaTactil,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulsado: { opacity: 0.5 },
});
