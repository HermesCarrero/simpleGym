import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';

import { fuentes, medidas, tamanos } from '../theme';
import { Boton } from './Boton';
import { crearEstilos, useColores } from './estilos';

/** Carga en curso o, si ha fallado, aviso con reintento. */
export function EstadoCarga({ error, onReintentar }: { error: boolean; onReintentar: () => void }) {
  const styles = useStyles();
  const colores = useColores();
  return (
    <View style={styles.estado}>
      <StatusBar style="auto" />
      {error ? (
        <>
          <Text accessibilityRole="alert" style={styles.texto}>
            No se han podido leer los datos.
          </Text>
          <Boton texto="Reintentar" variante="contorno" onPress={onReintentar} />
        </>
      ) : (
        <ActivityIndicator color={colores.tinta} accessibilityLabel="Cargando" />
      )}
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  estado: { flex: 1, justifyContent: 'center', padding: medidas.margen, gap: 16 },
  texto: {
    color: colores.tinta,
    fontFamily: fuentes.texto,
    fontSize: tamanos.texto,
    textAlign: 'center',
  },
}));
