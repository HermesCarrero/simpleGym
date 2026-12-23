import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '../components/Boton';
import { DialogoConfirmacion } from '../components/DialogoConfirmacion';
import { Disco } from '../components/Disco';
import { EstadoCarga } from '../components/EstadoCarga';
import { Icono, type NombreIcono } from '../components/Icono';
import { useCarga } from '../components/useCarga';
import {
  crearEntrenamiento,
  descartarEntrenamiento,
  obtenerEntrenamientoEnCurso,
  obtenerUltimoUsuario,
} from '../db';
import { colores, coloresUsuario, fuentes, medidas, tamanos } from '../theme';

const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// `inicio` es hora local 'YYYY-MM-DDTHH:mm:ss'.
function fecha(inicio: string) {
  const [anio, mes, dia] = inicio.slice(0, 10).split('-').map(Number);
  return `${dias[new Date(anio, mes - 1, dia).getDay()]} ${dia} ${meses[mes - 1]}`;
}

async function leerMenu() {
  const usuario = await obtenerUltimoUsuario();
  return usuario && { usuario, enCurso: await obtenerEntrenamientoEnCurso(usuario.id) };
}

export default function Menu() {
  const insets = useSafeAreaInsets();
  const { datos, error, reintentar } = useCarga(leerMenu);
  const [fallo, setFallo] = useState<string>();
  const [confirmando, setConfirmando] = useState(false);
  // El menú sigue montado debajo de las otras pantallas: se libera siempre.
  const ocupado = useRef(false);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, enCurso } = datos;

  const ejecutar = async (tarea: () => void | Promise<void>, mensaje?: string) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(undefined);
    try {
      await tarea();
    } catch {
      setFallo(mensaje);
    } finally {
      ocupado.current = false;
    }
  };

  const nuevo = () =>
    ejecutar(async () => {
      await crearEntrenamiento(usuario.id);
      router.navigate('/entrenamiento');
    }, 'No se ha podido empezar el entrenamiento. Inténtalo de nuevo.');

  const descartar = (id: string) => {
    setConfirmando(false);
    ejecutar(async () => {
      await descartarEntrenamiento(usuario.id, id);
      reintentar();
    }, 'No se ha podido descartar el entrenamiento. Inténtalo de nuevo.');
  };

  return (
    <View style={styles.pantalla}>
      <StatusBar style="light" />
      <View
        style={[
          styles.banda,
          {
            backgroundColor: coloresUsuario[usuario.color],
            height: medidas.cabeceraMenu + insets.top,
          },
        ]}
      >
        <View style={styles.disco}>
          <Disco tamano={medidas.discoMenu} />
        </View>
        <Text
          accessibilityRole="header"
          style={styles.nombre}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {usuario.nombre}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.contenido,
          { paddingBottom: insets.bottom + medidas.margen },
        ]}
      >
        {fallo && (
          <Text accessibilityRole="alert" style={styles.error}>
            {fallo}
          </Text>
        )}
        {enCurso ? (
          <View style={styles.enCurso}>
            <View>
              <Text accessibilityRole="header" style={styles.tituloEnCurso}>
                Entrenamiento en curso
              </Text>
              <Text style={styles.fecha}>{fecha(enCurso.inicio)}</Text>
            </View>
            <Boton
              texto="Continuar"
              alto={medidas.botonContinuar}
              tamanoTexto={tamanos.botonContinuar}
              onPress={() => ejecutar(() => router.navigate('/entrenamiento'))}
            />
            <Boton texto="Descartar" variante="texto" onPress={() => setConfirmando(true)} />
          </View>
        ) : (
          <Boton
            texto="Nuevo entrenamiento"
            icono="mas"
            alto={medidas.botonGrande}
            tamanoTexto={tamanos.botonGrande}
            onPress={nuevo}
          />
        )}
        <View>
          <Fila
            icono="reloj"
            titulo="Entrenamientos guardados"
            nota="Consulta los anteriores"
            onPress={() => ejecutar(() => router.navigate('/guardados'))}
          />
          <Fila
            icono="ajustes"
            titulo="Opciones"
            nota="Descanso, exportar e importar"
            onPress={() => ejecutar(() => router.navigate('/opciones'))}
          />
          <Fila
            icono="usuarios"
            titulo="Cambiar de usuario"
            onPress={() => ejecutar(() => router.replace('/usuarios'))}
          />
        </View>
      </ScrollView>
      <DialogoConfirmacion
        visible={confirmando && enCurso !== null}
        titulo="¿Descartar el entrenamiento?"
        textoConfirmar="Descartar"
        onConfirmar={() => enCurso && descartar(enCurso.id)}
        onCancelar={() => setConfirmando(false)}
      >
        <Text style={styles.texto}>Se borrará lo que hayas apuntado. No se puede deshacer.</Text>
      </DialogoConfirmacion>
    </View>
  );
}

type PropsFila = { icono: NombreIcono; titulo: string; nota?: string; onPress: () => void };

function Fila({ icono, titulo, nota, onPress }: PropsFila) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.fila, pressed && styles.pulsado]}
    >
      <Icono nombre={icono} color={colores.tinta} tamano={medidas.iconoFila} />
      <View style={styles.textosFila}>
        <Text style={styles.tituloFila}>{titulo}</Text>
        {nota && <Text style={styles.nota}>{nota}</Text>}
      </View>
      <Icono nombre="siguiente" color={colores.textoSuave} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  banda: { justifyContent: 'flex-end', overflow: 'hidden' },
  disco: { position: 'absolute', right: -90, top: -62 },
  nombre: {
    marginHorizontal: medidas.margen,
    marginBottom: 12,
    color: colores.fondo,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.nombreMenu,
  },
  contenido: { padding: medidas.margen, gap: 16 },
  enCurso: { gap: 12 },
  tituloEnCurso: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloEnCurso,
  },
  fecha: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  fila: {
    minHeight: medidas.fila,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colores.linea,
  },
  pulsado: { opacity: 0.6 },
  textosFila: { flex: 1 },
  tituloFila: { color: colores.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.fila },
  nota: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.nota },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
});
