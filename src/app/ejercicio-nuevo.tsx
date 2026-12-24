import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '../components/Boton';
import { Cabecera } from '../components/Cabecera';
import { EstadoCarga } from '../components/EstadoCarga';
import { Fila } from '../components/Fila';
import { crearEstilos } from '../components/estilos';
import { useCarga } from '../components/useCarga';
import { anadirEjercicio, listarEjercicios, normalizarNombre, obtenerUsuario } from '../db';
import { coloresUsuario, fuentes, medidas, tamanos } from '../theme';

const erroresNombre = {
  vacio: 'Escribe un nombre',
  yaEsta: 'Ese ejercicio ya está en el entrenamiento',
};

export default function EjercicioNuevo() {
  const styles = useStyles();
  const { usuarioId } = useLocalSearchParams<{ usuarioId: string }>();
  const insets = useSafeAreaInsets();
  const leer = useCallback(async () => {
    const usuario = await obtenerUsuario(usuarioId);
    return usuario && { usuario, ejercicios: await listarEjercicios(usuarioId) };
  }, [usuarioId]);
  const { datos, error, reintentar } = useCarga(leer);
  const [nombre, setNombre] = useState('');
  const [errorNombre, setErrorNombre] = useState<string>();
  const [fallo, setFallo] = useState(false);
  const ocupado = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);

  if (datos === null) return <Redirect href="/usuarios" />;
  if (datos === undefined || error) {
    return <EstadoCarga error={error} onReintentar={reintentar} />;
  }
  const { usuario, ejercicios } = datos;
  const buscado = normalizarNombre(nombre);
  const coincidencias = ejercicios.filter((e) => normalizarNombre(e.nombre).includes(buscado));

  const anadir = async (elegido: string) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(false);
    setErrorNombre(undefined);
    try {
      const resultado = await anadirEjercicio(usuario.id, elegido);
      if (resultado.ok) {
        router.back();
        return;
      }
      setErrorNombre(erroresNombre[resultado.error]);
    } catch {
      setFallo(true);
    }
    // El error sale arriba, y la lista puede estar desplazada.
    scroll.current?.scrollTo({ y: 0 });
    ocupado.current = false;
  };

  return (
    <View style={styles.pantalla}>
      <Cabecera
        color={coloresUsuario[usuario.color]}
        titulo="Añadir ejercicio"
        nombreUsuario={usuario.nombre}
        onAtras={() => router.back()}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.pantalla}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 12 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.grupo}>
            <Text style={styles.rotulo}>Nombre del ejercicio</Text>
            <TextInput
              accessibilityLabel="Nombre del ejercicio"
              value={nombre}
              onChangeText={(texto) => {
                setNombre(texto);
                setErrorNombre(undefined);
              }}
              maxLength={40}
              autoFocus
              returnKeyType="done"
              // El teclado se queda abierto para corregir si hay error.
              submitBehavior="submit"
              onSubmitEditing={() => anadir(nombre)}
              style={styles.campo}
            />
            {errorNombre && (
              <Text accessibilityRole="alert" style={styles.error}>
                {errorNombre}
              </Text>
            )}
          </View>
          {fallo && (
            <Text accessibilityRole="alert" style={styles.error}>
              No se ha podido añadir el ejercicio. Inténtalo de nuevo.
            </Text>
          )}
          <Boton texto="Añadir" onPress={() => anadir(nombre)} />
          {coincidencias.length > 0 && (
            <View>
              <Text accessibilityRole="header" style={styles.rotulo}>
                Tus ejercicios
              </Text>
              {coincidencias.map((ejercicio) => (
                <Fila
                  key={ejercicio.id}
                  titulo={ejercicio.nombre}
                  onPress={() => anadir(ejercicio.nombre)}
                />
              ))}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: medidas.margen, gap: 16 },
  grupo: { gap: 8 },
  rotulo: { color: colores.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.texto },
  campo: {
    height: 56,
    borderWidth: 2,
    borderColor: colores.tinta,
    borderRadius: medidas.radio,
    paddingHorizontal: 12,
    color: colores.tinta,
    fontFamily: fuentes.texto,
    fontSize: tamanos.campo,
  },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
}));
