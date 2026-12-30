import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { pararAlarma, useAlarmasSonando } from '../lib/descanso';
import { fijos, fuentes, medidas, tamanos } from '../theme';
import { crearEstilos } from './estilos';

/** Los descansos que han terminado, encima de cualquier pantalla. Arriba, para que no lo tape el teclado. */
export function AvisoAlarma() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const alarmas = useAlarmasSonando();
  if (alarmas.length === 0) return null;

  return (
    <View pointerEvents="box-none" style={[styles.avisos, { top: insets.top + 8 }]}>
      {alarmas.map(({ id, nombre, ejercicio }) => (
        <View key={id} style={styles.aviso}>
          <View accessibilityRole="alert" style={styles.textos}>
            <Text style={styles.titulo} numberOfLines={2}>
              Descanso de {nombre} terminado
            </Text>
            <Text style={styles.ejercicio} numberOfLines={1}>
              {ejercicio}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Parar la alarma de ${nombre}`}
            onPress={() => pararAlarma(id)}
            style={({ pressed }) => [styles.parar, pressed && styles.pulsado]}
          >
            <Text style={styles.textoParar}>Parar</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  avisos: { position: 'absolute', left: 12, right: 12, gap: 8 },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: medidas.radioTarjeta,
    borderWidth: 2,
    borderColor: fijos.descanso,
    backgroundColor: colores.barra,
    elevation: 8,
  },
  textos: { flex: 1 },
  titulo: { color: fijos.blanco, fontFamily: fuentes.textoFuerte, fontSize: tamanos.boton },
  ejercicio: { color: fijos.blanco, fontFamily: fuentes.texto, fontSize: tamanos.nota },
  parar: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderRadius: medidas.radio,
    backgroundColor: fijos.descanso,
  },
  pulsado: { opacity: 0.7 },
  textoParar: { color: fijos.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.botonGrande },
}));
