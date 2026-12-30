import { Redirect, router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarrasSemanas } from '../components/BarrasSemanas';
import { Cabecera } from '../components/Cabecera';
import { EstadoCarga } from '../components/EstadoCarga';
import { crearEstilos } from '../components/estilos';
import { fechaCorta, nombreMes } from '../components/fecha';
import { Fila } from '../components/Fila';
import { LineaMini } from '../components/LineaMini';
import { mostrarNumero, textoValor } from '../components/numeros';
import { useCarga } from '../components/useCarga';
import {
  listarEjercicios,
  listarGuardadosCompletos,
  obtenerUltimoUsuario,
  type Marca,
} from '../db';
import {
  DIAS_INICIAL,
  marcasPorEjercicio,
  medidasDe,
  puntosDe,
  puntosDesde,
  resumenMes,
  semanasDe,
} from '../lib/estadisticas';
import { coloresUsuario, fuentes, medidas, tamanos } from '../theme';

function progresoDe(marcas: Marca[], hoy: Date): { nota: string; valores: number[] } {
  const [medida] = medidasDe(marcas);
  const puntos = medida ? puntosDesde(puntosDe(marcas, medida), DIAS_INICIAL, hoy) : [];
  const valores = puntos.map(({ valor }) => valor);
  if (valores.length < 2) {
    return { nota: `Última vez: ${fechaCorta(marcas[0].inicio)}`, valores: [] };
  }
  const ultimo = valores[valores.length - 1];
  // Los pesos llevan dos decimales: sin redondear, 62,55 − 60,1 no es exacto.
  const cambio = Math.round((ultimo - valores[0]) * 100) / 100;
  const texto =
    cambio === 0
      ? 'igual'
      : `ha ${cambio > 0 ? 'subido' : 'bajado'} ${mostrarNumero(Math.abs(cambio))}`;
  return { nota: `${textoValor(ultimo, medida)}, ${texto}`, valores };
}

async function leerEstadisticas() {
  const usuario = await obtenerUltimoUsuario();
  if (!usuario) return null;
  const [registrados, guardados] = await Promise.all([
    listarEjercicios(usuario.id),
    listarGuardadosCompletos(usuario.id),
  ]);
  const hoy = new Date();
  const marcas = new Map(marcasPorEjercicio(guardados).map((e) => [e.id, e.marcas]));
  return {
    usuario,
    hayGuardados: guardados.length > 0,
    mes: nombreMes(hoy),
    resumen: resumenMes(guardados, hoy),
    semanas: semanasDe(guardados, hoy),
    // En el mismo orden que en "Mis ejercicios".
    ejercicios: registrados.flatMap(({ id, nombre }) => {
      const suyas = marcas.get(id);
      return suyas ? [{ id, nombre, ...progresoDe(suyas, hoy) }] : [];
    }),
  };
}

export default function Estadisticas() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { datos, error, reintentar } = useCarga(leerEstadisticas);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, hayGuardados, mes, resumen, semanas, ejercicios } = datos;
  const color = coloresUsuario[usuario.color];
  const cifras = [
    {
      total: resumen.entrenamientos,
      texto: resumen.entrenamientos === 1 ? 'entrenamiento' : 'entrenamientos',
    },
    { total: resumen.series, texto: resumen.series === 1 ? 'serie' : 'series' },
    {
      total: resumen.records,
      texto: resumen.records === 1 ? 'ejercicio con récord' : 'ejercicios con récord',
    },
  ];

  return (
    <View style={styles.pantalla}>
      <Cabecera
        color={color}
        titulo="Estadísticas"
        nombreUsuario={usuario.nombre}
        onAtras={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 12 }]}
      >
        {hayGuardados ? (
          <>
            <View style={styles.grupo}>
              <Text accessibilityRole="header" style={styles.titulo}>
                {mes}
              </Text>
              <View style={styles.cifras}>
                {cifras.map(({ total, texto }) => (
                  <View key={texto} accessible style={styles.cifra}>
                    <Text style={styles.total}>{total}</Text>
                    <Text style={styles.nota}>{texto}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={styles.grupo}>
              <Text accessibilityRole="header" style={styles.titulo}>
                Entrenamientos por semana
              </Text>
              <BarrasSemanas semanas={semanas} color={color} />
            </View>
            <View>
              <Text accessibilityRole="header" style={styles.titulo}>
                Tus ejercicios
              </Text>
              <Text style={styles.nota}>Últimos {DIAS_INICIAL} días</Text>
              {ejercicios.map(({ id, nombre, nota, valores }) => (
                <Fila
                  key={id}
                  titulo={nombre}
                  nota={nota}
                  onPress={() => router.navigate({ pathname: '/ejercicio/[id]', params: { id } })}
                >
                  {valores.length > 0 && <LineaMini valores={valores} color={color} />}
                </Fila>
              ))}
            </View>
          </>
        ) : (
          <Text style={styles.texto}>Aquí verás tu progreso cuando guardes un entrenamiento.</Text>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen, gap: 24 },
  grupo: { gap: 8 },
  titulo: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloSeccion,
  },
  cifras: { flexDirection: 'row', gap: 16 },
  // Cada una según su texto: "entrenamientos" necesita más ancho que "series".
  cifra: { flexGrow: 1, flexShrink: 1 },
  total: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.cifraResumen,
  },
  nota: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.nota },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
}));
