import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { fuentes, medidas, tamanos } from '../theme';
import { Icono, type NombreIcono } from './Icono';
import { crearEstilos, useColores } from './estilos';

type Props = {
  icono?: NombreIcono;
  titulo: string;
  nota?: string;
  onPress: () => void;
  /** Entre los textos y la flecha. */
  children?: ReactNode;
};

export function Fila({ icono, titulo, nota, onPress, children }: Props) {
  const styles = useStyles();
  const colores = useColores();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.fila, pressed && styles.pulsado]}
    >
      {icono && <Icono nombre={icono} color={colores.tinta} tamano={medidas.iconoFila} />}
      <View style={styles.textos}>
        <Text style={styles.titulo}>{titulo}</Text>
        {nota && <Text style={styles.nota}>{nota}</Text>}
      </View>
      {children}
      <Icono nombre="siguiente" color={colores.textoSuave} />
    </Pressable>
  );
}

const useStyles = crearEstilos((colores) => ({
  fila: {
    minHeight: medidas.fila,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colores.linea,
  },
  pulsado: { opacity: 0.6 },
  textos: { flex: 1 },
  titulo: { color: colores.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.fila },
  nota: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.nota },
}));
