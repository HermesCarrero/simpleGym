import { useEffect, useRef } from 'react';
import { ScrollView, Text, View, type ScrollViewInstance } from 'react-native';

import { fuentes, medidas, tamanos } from '../theme';
import { crearEstilos } from './estilos';

type Props = {
  valor: number;
  /** Al cambiar, la rueda vuelve a `valor` aunque sea el mismo de antes. */
  recolocar: number;
  maximo: number;
  /** Texto visible bajo la rueda. */
  unidad: string;
  etiqueta: string;
  /** También mientras gira: no debe repintar en cada llamada. */
  onCambio: (valor: number) => void;
};

const ALTO = medidas.filaRueda;

/** Rueda vertical de 0 a `maximo`: el número del centro es el elegido. */
export function Rueda({ valor, recolocar, maximo, unidad, etiqueta, onCambio }: Props) {
  const styles = useStyles();
  const lista = useRef<ScrollViewInstance>(null);
  // El número que está en el centro, también mientras se gira.
  const actual = useRef(valor);

  const colocar = () => lista.current?.scrollTo({ y: actual.current * ALTO, animated: false });

  const elegir = (nuevo: number) => {
    if (nuevo === actual.current) return;
    actual.current = nuevo;
    onCambio(nuevo);
  };

  // Cambio desde fuera (valores rápidos).
  useEffect(() => {
    if (valor === actual.current) return;
    actual.current = valor;
    colocar();
  }, [valor, recolocar]);

  const limitar = (n: number) => Math.min(maximo, Math.max(0, n));

  return (
    <View style={styles.columna}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={etiqueta}
        accessibilityValue={{ text: String(valor) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          const paso = nativeEvent.actionName === 'increment' ? 1 : -1;
          elegir(limitar(actual.current + paso));
          colocar();
        }}
      >
        <ScrollView
          ref={lista}
          style={styles.lista}
          contentContainerStyle={styles.contenido}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={ALTO}
          scrollEventThrottle={16}
          onContentSizeChange={colocar}
          onScroll={({ nativeEvent }) =>
            elegir(limitar(Math.round(nativeEvent.contentOffset.y / ALTO)))
          }
        >
          {Array.from({ length: maximo + 1 }, (_, n) => (
            <View key={n} style={styles.fila}>
              <Text maxFontSizeMultiplier={1} style={styles.cifra}>
                {String(n).padStart(2, '0')}
              </Text>
            </View>
          ))}
        </ScrollView>
        {/* Atenúan a los vecinos sin repintar los números al girar. */}
        <View style={[styles.velo, styles.veloArriba]} />
        <View style={[styles.velo, styles.veloAbajo]} />
      </View>
      <Text style={styles.unidad}>{unidad}</Text>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  columna: { flex: 1, alignItems: 'stretch' },
  lista: { height: ALTO * 3 },
  contenido: { paddingVertical: ALTO },
  fila: { height: ALTO, alignItems: 'center', justifyContent: 'center' },
  cifra: { color: colores.tinta, fontFamily: fuentes.tituloFuerte, fontSize: tamanos.cifraRueda },
  velo: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ALTO,
    backgroundColor: colores.fondo,
    opacity: 0.7,
    pointerEvents: 'none',
  },
  veloArriba: { top: 0 },
  veloAbajo: { bottom: 0 },
  unidad: {
    color: colores.textoSuave,
    fontFamily: fuentes.texto,
    fontSize: tamanos.texto,
    textAlign: 'center',
  },
}));
