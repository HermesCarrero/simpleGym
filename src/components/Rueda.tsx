import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import { colores, fuentes, medidas, tamanos } from '../theme';

type Props = {
  valor: number;
  maximo: number;
  /** Texto visible bajo la rueda. */
  unidad: string;
  etiqueta: string;
  onCambio: (valor: number) => void;
};

const ALTO = medidas.filaRueda;

/** Rueda vertical de 0 a `maximo`: el número del centro es el elegido. */
export function Rueda({ valor, maximo, unidad, etiqueta, onCambio }: Props) {
  const lista = useRef<ScrollViewInstance>(null);
  // El número que está en el centro, también mientras se gira.
  const actual = useRef(valor);
  const [centro, setCentro] = useState(valor);

  const colocar = () => lista.current?.scrollTo({ y: actual.current * ALTO, animated: false });

  const elegir = (nuevo: number) => {
    if (nuevo === actual.current) return;
    actual.current = nuevo;
    setCentro(nuevo);
    onCambio(nuevo);
  };

  // Cambio desde fuera (valores rápidos).
  useEffect(() => {
    if (valor === actual.current) return;
    actual.current = valor;
    setCentro(valor);
    colocar();
  }, [valor]);

  const limitar = (n: number) => Math.min(maximo, Math.max(0, n));

  return (
    <View style={styles.columna}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={etiqueta}
        accessibilityValue={{ text: String(centro) }}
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
          decelerationRate="fast"
          scrollEventThrottle={16}
          onContentSizeChange={colocar}
          onScroll={({ nativeEvent }) =>
            elegir(limitar(Math.round(nativeEvent.contentOffset.y / ALTO)))
          }
        >
          {Array.from({ length: maximo + 1 }, (_, n) => (
            <View key={n} style={styles.fila}>
              <Text
                maxFontSizeMultiplier={1}
                style={[styles.cifra, n !== centro && styles.vecina]}
              >
                {String(n).padStart(2, '0')}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
      <Text style={styles.unidad}>{unidad}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  columna: { flex: 1, alignItems: 'stretch' },
  lista: { height: ALTO * 3 },
  contenido: { paddingVertical: ALTO },
  fila: { height: ALTO, alignItems: 'center', justifyContent: 'center' },
  cifra: { color: colores.tinta, fontFamily: fuentes.tituloFuerte, fontSize: tamanos.cifraRueda },
  vecina: { opacity: 0.3, fontSize: tamanos.cifraRuedaVecina },
  unidad: {
    color: colores.textoSuave,
    fontFamily: fuentes.texto,
    fontSize: tamanos.texto,
    textAlign: 'center',
  },
});
