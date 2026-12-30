import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { Marca } from '../db';
import {
  DIAS_INICIAL,
  medidasDe,
  puntosDe,
  puntosDesde,
  recordDe,
  type Medida,
} from '../lib/estadisticas';
import { fijos, fuentes, medidas, tamanos } from '../theme';
import { crearEstilos, useTrazo } from './estilos';
import { fecha } from './fecha';
import { Grafica } from './Grafica';
import { mostrarNumero, textoSeries, textoValor, unidadDe } from './numeros';

const NOMBRES: Record<Medida, string> = {
  peso: 'Peso máximo',
  kilos: 'Kilos totales',
  repeticiones: 'Repeticiones',
};

const PERIODOS: { dias: number | null; texto: string; frase: string }[] = [
  { dias: 30, texto: '30 días', frase: 'En 30 días' },
  { dias: DIAS_INICIAL, texto: '90 días', frase: 'En 90 días' },
  { dias: 365, texto: '1 año', frase: 'En 1 año' },
  { dias: null, texto: 'Todo', frase: 'Desde el principio' },
];

/** Récord, gráfica y marcas de un ejercicio. `marcas`: al menos una, la más reciente primero. */
export function Progreso({ marcas, color }: { marcas: Marca[]; color: string }) {
  const styles = useStyles();
  const trazo = useTrazo(color);
  const [medidaElegida, setMedidaElegida] = useState<Medida>();
  const [periodo, setPeriodo] = useState(PERIODOS[1]);
  const [marcaElegida, setMarcaElegida] = useState<string>();

  const disponibles = medidasDe(marcas);
  const medida =
    medidaElegida && disponibles.includes(medidaElegida) ? medidaElegida : disponibles[0];
  const puntos = medida ? puntosDe(marcas, medida) : [];
  const record = recordDe(puntos);
  const visibles = puntosDesde(puntos, periodo.dias, new Date());

  return (
    // Tocar en cualquier otro sitio cierra la ventana del punto. Sin importantForAccessibility,
    // TalkBack leería toda la ficha como un solo botón.
    <Pressable
      accessible={false}
      importantForAccessibility="no"
      onPress={() => setMarcaElegida(undefined)}
      style={styles.contenido}
    >
      {disponibles.length > 1 && (
        <View accessibilityRole="radiogroup" accessibilityLabel="Medida" style={styles.opciones}>
          {disponibles.map((opcion) => {
            const activa = opcion === medida;
            return (
              <Pressable
                key={opcion}
                accessibilityRole="radio"
                accessibilityState={{ selected: activa, checked: activa }}
                onPress={() => {
                  setMedidaElegida(opcion);
                  setMarcaElegida(undefined);
                }}
                style={({ pressed }) => [
                  styles.medida,
                  activa && { backgroundColor: color, borderColor: color },
                  pressed && styles.pulsado,
                ]}
              >
                <Text style={[styles.textoMedida, activa && styles.textoMedidaActiva]}>
                  {NOMBRES[opcion]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {medida && record && (
        <View>
          <Text style={styles.record}>
            {mostrarNumero(record.valor)}
            <Text style={styles.unidad}> {unidadDe(medida)}</Text>
          </Text>
          <Text style={styles.suave}>Tu récord, {fecha(record.marca.inicio).toLowerCase()}</Text>
        </View>
      )}
      {medida && puntos.length === 1 && (
        <Text style={styles.texto}>La gráfica aparecerá cuando lo repitas.</Text>
      )}
      {medida && puntos.length > 1 && (
        <>
          {visibles.length > 1 ? (
            <Grafica
              puntos={visibles}
              medida={medida}
              color={color}
              elegida={marcaElegida}
              onElegir={setMarcaElegida}
            />
          ) : (
            <Text style={styles.texto}>
              {visibles.length === 1
                ? 'Solo hay un entrenamiento en este periodo. Elige uno más largo.'
                : `No hay entrenamientos en este periodo. El último es del ${fecha(
                    puntos[puntos.length - 1].marca.inicio
                  ).toLowerCase()}.`}
            </Text>
          )}
          <View accessibilityRole="radiogroup" accessibilityLabel="Periodo" style={styles.opciones}>
            {PERIODOS.map((opcion) => {
              const activo = opcion === periodo;
              return (
                <Pressable
                  key={opcion.texto}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: activo, checked: activo }}
                  onPress={() => {
                    setPeriodo(opcion);
                    setMarcaElegida(undefined);
                  }}
                  style={({ pressed }) => [
                    styles.periodo,
                    activo && { borderBottomColor: trazo },
                    pressed && styles.pulsado,
                  ]}
                >
                  <Text style={[styles.textoPeriodo, activo && styles.textoPeriodoActivo]}>
                    {opcion.texto}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {visibles.length > 1 && (
            <Text style={styles.texto}>
              {periodo.frase}: de {mostrarNumero(visibles[0].valor)} a{' '}
              {textoValor(visibles[visibles.length - 1].valor, medida)}
            </Text>
          )}
        </>
      )}
      <Text accessibilityRole="header" style={styles.titulo}>
        Marcas
      </Text>
      {marcas.map((marca) => (
        <View key={marca.id}>
          <Text style={styles.rotulo}>{fecha(marca.inicio)}</Text>
          <Text style={styles.texto}>{textoSeries(marca.series)}</Text>
        </View>
      ))}
    </Pressable>
  );
}

const useStyles = crearEstilos((colores) => ({
  contenido: { flexGrow: 1, gap: 16 },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pulsado: { opacity: 0.7 },
  medida: {
    flexGrow: 1,
    minHeight: medidas.zonaTactil,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: medidas.radio,
    borderWidth: 1.5,
    borderColor: colores.bordeCampo,
  },
  textoMedida: { color: colores.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.rapido },
  textoMedidaActiva: { color: fijos.blanco },
  periodo: {
    flexGrow: 1,
    minHeight: medidas.zonaTactil,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderBottomWidth: 3,
    borderBottomColor: colores.linea,
  },
  textoPeriodo: {
    color: colores.textoSuave,
    fontFamily: fuentes.textoFuerte,
    fontSize: tamanos.texto,
  },
  textoPeriodoActivo: { color: colores.tinta },
  record: { color: colores.tinta, fontFamily: fuentes.tituloFuerte, fontSize: tamanos.record },
  unidad: { fontSize: tamanos.tituloSeccion },
  titulo: {
    marginTop: 8,
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloSeccion,
  },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  suave: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  rotulo: { color: colores.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.texto },
}));
