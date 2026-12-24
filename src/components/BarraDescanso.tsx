import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Descanso } from '../db';
import { fijos, fuentes, medidas, tamanos } from '../theme';
import { crearEstilos } from './estilos';
import { minutos } from './numeros';
import { useRestante } from './useRestante';

type Props = {
  descanso: Descanso;
  nombreUsuario: string;
  onCancelar: () => void;
  onFin: () => void;
};

export function BarraDescanso({ descanso, nombreUsuario, onCancelar, onFin }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const restante = useRestante(descanso.fin);
  const terminado = restante === 0;

  useEffect(() => {
    if (terminado) onFin();
    // Solo al llegar a cero: `onFin` cambia en cada pintado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terminado]);

  // El scroll cuenta con la barra para el margen del sistema: al terminar se conserva.
  if (terminado) return <View style={{ height: insets.bottom }} />;
  const proporcion = Math.min(1, (restante * 1000) / (descanso.fin - descanso.inicio));

  return (
    <View style={styles.barra}>
      <View style={styles.linea}>
        <View style={[styles.relleno, { width: `${proporcion * 100}%` }]} />
      </View>
      <View style={[styles.fila, { paddingBottom: insets.bottom + 12 }]}>
        <Text style={styles.cuenta}>{minutos(restante)}</Text>
        <View style={styles.textos}>
          <Text style={styles.texto} numberOfLines={1}>
            Descanso de {nombreUsuario}
          </Text>
          <Text style={styles.texto} numberOfLines={1}>
            {descanso.ejercicio}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancelar descanso"
          onPress={onCancelar}
          style={({ pressed }) => [styles.cancelar, pressed && styles.pulsado]}
        >
          <Text style={styles.textoCancelar}>Cancelar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  barra: { backgroundColor: colores.barra },
  linea: { height: medidas.lineaDescanso, backgroundColor: fijos.lineaDescanso },
  relleno: { height: medidas.lineaDescanso, backgroundColor: fijos.descanso },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 8,
    paddingHorizontal: medidas.margen,
  },
  cuenta: { color: fijos.blanco, fontFamily: fuentes.tituloFuerte, fontSize: tamanos.cuentaBarra },
  textos: { flex: 1 },
  texto: { color: fijos.blanco, fontFamily: fuentes.texto, fontSize: tamanos.nota },
  cancelar: {
    minHeight: medidas.zonaTactil,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: medidas.radio,
    borderWidth: 1.5,
    borderColor: fijos.bordeCampo,
  },
  pulsado: { opacity: 0.7 },
  textoCancelar: { color: fijos.blanco, fontFamily: fuentes.textoFuerte, fontSize: tamanos.boton },
}));
