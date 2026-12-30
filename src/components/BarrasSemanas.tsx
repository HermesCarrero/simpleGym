import { Text, View } from 'react-native';

import type { Semana } from '../lib/estadisticas';
import { fuentes, medidas, tamanos } from '../theme';
import { crearEstilos, useTrazo } from './estilos';
import { fechaCorta, partesFecha } from './fecha';

const ALTO = 66;

/** Una barra por semana. Debajo, el día en que empieza, y el mes cuando cambia. */
export function BarrasSemanas({ semanas, color }: { semanas: Semana[]; color: string }) {
  const styles = useStyles();
  const trazo = useTrazo(color);
  const mayor = Math.max(...semanas.map(({ total }) => total), 1);
  return (
    <View
      accessible
      accessibilityLabel={semanas
        .map(({ inicio, total }) => `Semana del ${fechaCorta(inicio)}: ${total}`)
        .join('. ')}
      style={styles.semanas}
    >
      {semanas.map(({ inicio, total }, i) => {
        const { dia, mes } = partesFecha(inicio);
        const cambia = i === 0 || partesFecha(semanas[i - 1].inicio).mes !== mes;
        return (
          <View key={inicio} style={styles.semana}>
            <View style={styles.columna}>
              <Text style={styles.total}>{total}</Text>
              <View
                style={[styles.barra, { height: (total / mayor) * ALTO, backgroundColor: trazo }]}
              />
            </View>
            <Text style={styles.nota}>{dia}</Text>
            {cambia && <Text style={styles.nota}>{mes}</Text>}
          </View>
        );
      })}
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  semanas: { flexDirection: 'row' },
  semana: { flex: 1, alignItems: 'center' },
  columna: {
    alignSelf: 'stretch',
    // El número crece con la letra del sistema: el hueco no puede ser fijo.
    minHeight: ALTO + 24,
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colores.bordeCampo,
  },
  barra: {
    width: medidas.barraSemana,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  total: { color: colores.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.nota },
  nota: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.columna },
}));
