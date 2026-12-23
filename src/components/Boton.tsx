import { Pressable, StyleSheet, Text } from 'react-native';

import { colores, fuentes, medidas, tamanos } from '../theme';
import { Icono, type NombreIcono } from './Icono';

type Props = {
  texto: string;
  onPress: () => void;
  variante?: 'principal' | 'claro' | 'contorno' | 'texto';
  /** Fondo de la variante principal. */
  color?: string;
  icono?: NombreIcono;
  desactivado?: boolean;
  alto?: number;
  tamanoTexto?: number;
};

export function Boton({
  texto,
  onPress,
  variante = 'principal',
  color = colores.tinta,
  icono,
  desactivado = false,
  alto,
  tamanoTexto = tamanos.boton,
}: Props) {
  const colorTexto = variante === 'principal' ? colores.fondo : colores.tinta;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desactivado }}
      disabled={desactivado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.boton,
        alto !== undefined && { minHeight: alto },
        variante === 'principal' && { backgroundColor: color },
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

const styles = StyleSheet.create({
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
  claro: { backgroundColor: colores.fondo },
  contorno: { borderWidth: 2, borderColor: colores.tinta },
  pulsado: { opacity: 0.7 },
  desactivado: { opacity: 0.4 },
  texto: { fontFamily: fuentes.textoFuerte, textAlign: 'center' },
});
