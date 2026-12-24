import { Pressable, Text, View } from 'react-native';

import type { ResumenGuardado } from '../db';
import { fuentes, medidas, tamanos } from '../theme';
import { crearEstilos, useColores } from './estilos';
import { fecha, partesFecha } from './fecha';
import { Icono } from './Icono';

type Props = { entrenamiento: ResumenGuardado; onPress: () => void };

export function FilaGuardado({ entrenamiento, onPress }: Props) {
  const styles = useStyles();
  const colores = useColores();
  const { inicio, ejercicios, series } = entrenamiento;
  const { diaSemana, dia, mes, anio } = partesFecha(inicio);
  const nombres = ejercicios.join(', ');
  const resumen = `${ejercicios.length} ${ejercicios.length === 1 ? 'ejercicio' : 'ejercicios'}, ${series} ${series === 1 ? 'serie' : 'series'}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${fecha(inicio)}, ${nombres}, ${resumen}`}
      onPress={onPress}
      style={({ pressed }) => [styles.fila, pressed && styles.pulsado]}
    >
      <View style={styles.fecha}>
        <Text style={styles.dia}>{dia}</Text>
        <Text style={styles.suave}>{mes}</Text>
        {anio && <Text style={styles.suave}>{anio}</Text>}
      </View>
      <View style={styles.textos}>
        <Text style={styles.suave}>{diaSemana}</Text>
        <Text style={styles.ejercicios}>{nombres}</Text>
        <Text style={styles.suave}>{resumen}</Text>
      </View>
      <Icono nombre="siguiente" color={colores.textoSuave} />
    </Pressable>
  );
}

const useStyles = crearEstilos((colores) => ({
  fila: {
    minHeight: medidas.filaGuardado,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colores.linea,
  },
  pulsado: { opacity: 0.6 },
  fecha: { width: medidas.columnaFecha, alignItems: 'center' },
  dia: { color: colores.tinta, fontFamily: fuentes.tituloFuerte, fontSize: tamanos.diaGuardado },
  textos: { flex: 1 },
  ejercicios: {
    color: colores.tinta,
    fontFamily: fuentes.textoFuerte,
    fontSize: tamanos.ejerciciosGuardado,
  },
  suave: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.nota },
}));
