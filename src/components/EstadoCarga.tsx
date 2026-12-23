import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colores, fuentes, medidas, tamanos } from '../theme';
import { Boton } from './Boton';

/** Carga en curso o, si ha fallado, aviso con reintento. */
export function EstadoCarga({ error, onReintentar }: { error: boolean; onReintentar: () => void }) {
  return (
    <View style={styles.estado}>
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

const styles = StyleSheet.create({
  estado: { flex: 1, justifyContent: 'center', padding: medidas.margen, gap: 16 },
  texto: {
    color: colores.tinta,
    fontFamily: fuentes.texto,
    fontSize: tamanos.texto,
    textAlign: 'center',
  },
});
