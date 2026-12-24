import { Pressable, Text } from 'react-native';

import { fijos, fuentes, medidas, tamanos } from '../theme';
import { crearEstilos, useColores } from './estilos';
import { Icono, type NombreIcono } from './Icono';

type Props = {
  texto: string;
  onPress: () => void;
  variante?: 'principal' | 'claro' | 'contorno' | 'texto';
  icono?: NombreIcono;
  desactivado?: boolean;
  alto?: number;
  tamanoTexto?: number;
};

export function Boton({
  texto,
  onPress,
  variante = 'principal',
  icono,
  desactivado = false,
  alto,
  tamanoTexto = tamanos.boton,
}: Props) {
  const styles = useStyles();
  const colores = useColores();
  const colorTexto =
    variante === 'principal' ? colores.fondo : variante === 'claro' ? fijos.tinta : colores.tinta;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desactivado }}
      disabled={desactivado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.boton,
        alto !== undefined && { minHeight: alto },
        variante === 'principal' && styles.principal,
        variante === 'claro' && styles.claro,
        variante === 'contorno' && styles.contorno,
        pressed && styles.pulsado,
        desactivado && styles.desactivado,
      ]}
    >
      {icono && <Icono nombre={icono} color={colorTexto} />}
      <Text style={[styles.texto, { color: colorTexto, fontSize: tamanoTexto }]}>{texto}</Text>
    </Pressable>
  );
}

const useStyles = crearEstilos((colores) => ({
  boton: {
    minHeight: 52,
    borderRadius: medidas.radio,
    paddingHorizontal: medidas.margen,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  principal: { backgroundColor: colores.tinta },
  claro: { backgroundColor: fijos.blanco },
  contorno: { borderWidth: 2, borderColor: colores.tinta },
  pulsado: { opacity: 0.7 },
  desactivado: { opacity: 0.4 },
  texto: { fontFamily: fuentes.textoFuerte, textAlign: 'center' },
}));
