import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { escalaDe, type Medida, type Punto } from '../lib/estadisticas';
import { fijos, fuentes, medidas, tamanos } from '../theme';
import { crearEstilos, useColores, useModo, useTrazo } from './estilos';
import { fecha, fechaCorta } from './fecha';
import { mostrarNumero, textoSeries, textoValor } from './numeros';

type Props = {
  /** Dos o más, del más antiguo al más reciente. */
  puntos: Punto[];
  medida: Medida;
  color: string;
  /** Id de la marca que se ve en la ventana. */
  elegida?: string;
  onElegir: (id?: string) => void;
};

const ARRIBA = 12;
const ABAJO = 28;
const LADO = 10;
// Con más puntos se tapan entre ellos: queda solo la línea.
const PUNTOS_VISIBLES = 16;

export function Grafica({ puntos, medida, color, elegida, onElegir }: Props) {
  const styles = useStyles();
  const colores = useColores();
  const oscuro = useModo() === 'dark';
  const trazo = useTrazo(color);
  const [ancho, setAncho] = useState(0);
  // La ventana se coloca cuando se sabe cuánto ocupa.
  const [ventana, setVentana] = useState<{ width: number; height: number }>();

  const escala = escalaDe(puntos.map(({ valor }) => valor));
  const menor = escala[0];
  const mayor = escala[escala.length - 1];
  const etiquetas = escala.map(mostrarNumero);
  const columna = Math.max(...etiquetas.map((texto) => texto.length)) * 9 + 8;
  const base = medidas.grafica - ABAJO;
  const derecha = ancho - columna;
  const primero = puntos[0];
  const ultimo = puntos[puntos.length - 1];
  const duracion = ultimo.momento - primero.momento || 1;
  const x = (punto: Punto) =>
    LADO + ((punto.momento - primero.momento) / duracion) * (derecha - 2 * LADO);
  const y = (valor: number) => base - ((valor - menor) / (mayor - menor)) * (base - ARRIBA);
  const punto = puntos.find(({ marca }) => marca.id === elegida);

  const tocar = (dedo: number) => {
    const cercano = puntos.reduce((mejor, otro) =>
      Math.abs(x(otro) - dedo) < Math.abs(x(mejor) - dedo) ? otro : mejor
    );
    onElegir(cercano === punto ? undefined : cercano.marca.id);
  };

  const colocar = (visto: Punto) => {
    if (!ventana) return { opacity: 0 };
    const encima = y(visto.valor) - ventana.height - 14;
    return {
      left: Math.max(0, Math.min(ancho - ventana.width, x(visto) - ventana.width / 2)),
      top: encima >= 0 ? encima : y(visto.valor) + 14,
    };
  };

  return (
    <View style={styles.grafica} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
      {ancho > 0 && (
        <Pressable
          accessibilityRole="image"
          accessibilityLabel={`Gráfica: de ${textoValor(primero.valor, medida)}, el ${fecha(
            primero.marca.inicio
          ).toLowerCase()}, a ${textoValor(ultimo.valor, medida)}, el ${fecha(
            ultimo.marca.inicio
          ).toLowerCase()}`}
          onPress={(e) => tocar(e.nativeEvent.locationX)}
          style={styles.zona}
        >
          {/* Sin toques propios: locationX se mide siempre desde la zona. */}
          <View pointerEvents="none" style={styles.zona}>
            <Svg width={ancho} height={medidas.grafica}>
              {escala.map((valor) => (
                <Path
                  key={valor}
                  d={`M0 ${y(valor)}H${derecha}`}
                  stroke={colores.linea}
                  strokeWidth={1}
                />
              ))}
              {punto && (
                <Path
                  d={`M${x(punto)} ${ARRIBA}V${base}`}
                  stroke={colores.bordeCampo}
                  strokeWidth={1}
                />
              )}
              <Path
                d={`M${puntos.map((otro) => `${x(otro)} ${y(otro.valor)}`).join('L')}`}
                fill="none"
                stroke={trazo}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {(puntos.length > PUNTOS_VISIBLES ? [ultimo] : puntos).map((otro) => (
                <Circle
                  key={otro.marca.id}
                  cx={x(otro)}
                  cy={y(otro.valor)}
                  r={5}
                  fill={trazo}
                  stroke={colores.fondo}
                  strokeWidth={2}
                />
              ))}
              {punto && (
                <Circle
                  cx={x(punto)}
                  cy={y(punto.valor)}
                  r={9}
                  fill={trazo}
                  stroke={colores.fondo}
                  strokeWidth={2}
                />
              )}
            </Svg>
            {escala.map((valor, i) => (
              <Text
                key={valor}
                maxFontSizeMultiplier={1.2}
                style={[styles.eje, styles.ejeValor, { top: y(valor) - 9 }]}
              >
                {etiquetas[i]}
              </Text>
            ))}
            <View style={[styles.fechas, { width: derecha }]}>
              <Text maxFontSizeMultiplier={1.2} style={styles.eje}>
                {fechaCorta(primero.marca.inicio)}
              </Text>
              <Text maxFontSizeMultiplier={1.2} style={styles.eje}>
                {fechaCorta(ultimo.marca.inicio)}
              </Text>
            </View>
          </View>
        </Pressable>
      )}
      {punto && (
        <View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          onLayout={(e) => setVentana(e.nativeEvent.layout)}
          style={[styles.ventana, oscuro && styles.ventanaOscuro, colocar(punto)]}
        >
          <Text style={[styles.fecha, oscuro && styles.tintaOscuro]}>
            {fecha(punto.marca.inicio)}
          </Text>
          <Text style={[styles.valor, oscuro && styles.tintaOscuro]}>
            {textoValor(punto.valor, medida)}
          </Text>
          <Text style={[styles.series, oscuro && styles.tintaOscuro]}>
            {textoSeries(punto.marca.series)}
          </Text>
        </View>
      )}
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  // Por encima de lo que venga después: la ventana puede sobresalir.
  grafica: { height: medidas.grafica, zIndex: 1 },
  zona: { height: medidas.grafica },
  eje: {
    color: colores.textoSuave,
    fontFamily: fuentes.texto,
    fontSize: tamanos.columna,
    lineHeight: 18,
  },
  ejeValor: { position: 'absolute', right: 0 },
  fechas: {
    position: 'absolute',
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ventana: {
    position: 'absolute',
    maxWidth: 240,
    borderRadius: medidas.radio,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: fijos.tinta,
  },
  ventanaOscuro: { backgroundColor: colores.tinta },
  tintaOscuro: { color: fijos.tinta },
  fecha: { color: fijos.blanco, fontFamily: fuentes.textoFuerte, fontSize: tamanos.nota },
  valor: { color: fijos.blanco, fontFamily: fuentes.tituloFuerte, fontSize: tamanos.marcaPunto },
  series: { color: fijos.blanco, fontFamily: fuentes.texto, fontSize: tamanos.nota },
}));
