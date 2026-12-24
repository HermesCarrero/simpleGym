import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { DatosUsuario, ResultadoUsuario } from '../db';
import {
  avataresUsuario,
  coloresUsuario,
  fijos,
  fuentes,
  medidas,
  tamanos,
  type AvatarUsuario,
  type ColorUsuario,
} from '../theme';
import { Avatar } from './Avatar';
import { Boton } from './Boton';
import { Cabecera } from './Cabecera';
import { DialogoConfirmacion } from './DialogoConfirmacion';
import { Disco } from './Disco';
import { Icono } from './Icono';
import { crearEstilos, useColores } from './estilos';

const erroresNombre = {
  vacio: 'Escribe un nombre',
  repetido: 'Ya hay un usuario con ese nombre',
};

type Props = {
  titulo: string;
  textoGuardar: string;
  inicial: DatosUsuario;
  onGuardar: (datos: DatosUsuario) => Promise<ResultadoUsuario>;
  /** Solo al editar. */
  onBorrar?: () => Promise<void>;
};

export function FormularioUsuario({ titulo, textoGuardar, inicial, onGuardar, onBorrar }: Props) {
  const styles = useStyles();
  const colores = useColores();
  const insets = useSafeAreaInsets();
  const [nombre, setNombre] = useState(inicial.nombre);
  const [color, setColor] = useState(inicial.color);
  const [avatar, setAvatar] = useState(inicial.avatar);
  const [errorNombre, setErrorNombre] = useState<string>();
  const [fallo, setFallo] = useState<string>();
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  // El estado tarda un render en desactivar los botones; la referencia, no.
  const enCurso = useRef(false);

  // La tarea devuelve true si hay que salir de la pantalla.
  const ejecutar = async (tarea: () => Promise<boolean>, mensaje: string) => {
    if (enCurso.current) return;
    enCurso.current = true;
    setOcupado(true);
    setFallo(undefined);
    try {
      if (await tarea()) {
        router.back();
        return;
      }
    } catch {
      setFallo(mensaje);
    }
    enCurso.current = false;
    setOcupado(false);
  };

  const guardar = () =>
    ejecutar(async () => {
      const resultado = await onGuardar({ nombre, color, avatar });
      if (!resultado.ok) setErrorNombre(erroresNombre[resultado.error]);
      return resultado.ok;
    }, 'No se ha podido guardar. Inténtalo de nuevo.');

  const borrar = () => {
    setConfirmando(false);
    ejecutar(async () => {
      await onBorrar?.();
      return true;
    }, 'No se ha podido borrar. Inténtalo de nuevo.');
  };

  return (
    <View style={styles.pantalla}>
      <Cabecera color={coloresUsuario[color]} titulo={titulo} onAtras={() => router.back()} />
      <KeyboardAvoidingView behavior="padding" style={styles.pantalla}>
        <ScrollView
          contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 12 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.grupo}>
            <Text style={styles.rotulo}>Nombre</Text>
            <TextInput
              accessibilityLabel="Nombre"
              value={nombre}
              onChangeText={(texto) => {
                setNombre(texto);
                setErrorNombre(undefined);
              }}
              maxLength={30}
              style={styles.campo}
            />
            {errorNombre && (
              <Text accessibilityRole="alert" style={styles.error}>
                {errorNombre}
              </Text>
            )}
          </View>
          <View style={styles.grupo}>
            <Text style={styles.rotulo}>Color</Text>
            <View accessibilityRole="radiogroup" style={styles.rejilla}>
              {(Object.keys(coloresUsuario) as ColorUsuario[]).map((opcion) => {
                const elegido = opcion === color;
                const etiqueta = opcion[0].toUpperCase() + opcion.slice(1);
                return (
                  <Pressable
                    key={opcion}
                    accessibilityRole="radio"
                    accessibilityLabel={etiqueta}
                    accessibilityState={{ selected: elegido, checked: elegido }}
                    onPress={() => setColor(opcion)}
                    style={styles.opcion}
                  >
                    <View
                      style={[
                        styles.circulo,
                        {
                          backgroundColor: coloresUsuario[opcion],
                          borderColor: elegido ? colores.tinta : coloresUsuario[opcion],
                        },
                      ]}
                    >
                      {elegido && <Icono nombre="marca" color={fijos.blanco} />}
                    </View>
                    <Text style={styles.nombreColor}>{etiqueta}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.grupo}>
            <Text style={styles.rotulo}>Avatar</Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="Avatar" style={styles.rejilla}>
              {[null, ...(Object.keys(avataresUsuario) as AvatarUsuario[])].map((opcion) => {
                const elegido = opcion === avatar;
                const etiqueta = opcion ? avataresUsuario[opcion] : 'Sin avatar';
                return (
                  <Pressable
                    key={etiqueta}
                    accessibilityRole="radio"
                    accessibilityLabel={etiqueta}
                    accessibilityState={{ selected: elegido, checked: elegido }}
                    onPress={() => setAvatar(opcion)}
                    style={styles.opcion}
                  >
                    <View
                      style={[
                        styles.cuadro,
                        {
                          backgroundColor: coloresUsuario[color],
                          borderColor: elegido ? colores.tinta : coloresUsuario[color],
                        },
                      ]}
                    >
                      {opcion ? (
                        <Avatar avatar={opcion} tamano={medidas.avatarOpcion} />
                      ) : (
                        <Disco tamano={medidas.avatarOpcion} />
                      )}
                    </View>
                    <Text style={[styles.nombreColor, elegido && styles.nombreElegido]}>
                      {etiqueta}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.pie}>
            {fallo && (
              <Text accessibilityRole="alert" style={styles.error}>
                {fallo}
              </Text>
            )}
            <Boton texto={textoGuardar} onPress={guardar} desactivado={ocupado} />
            {onBorrar && (
              <Boton
                texto="Borrar usuario"
                variante="contorno"
                icono="papelera"
                onPress={() => setConfirmando(true)}
                desactivado={ocupado}
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <DialogoConfirmacion
        visible={confirmando}
        titulo={`¿Borrar a ${inicial.nombre}?`}
        textoConfirmar="Borrar usuario"
        onConfirmar={borrar}
        onCancelar={() => setConfirmando(false)}
      >
        <Text style={styles.texto}>
          Se borrarán todos sus entrenamientos y ejercicios. No se puede deshacer.
        </Text>
      </DialogoConfirmacion>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { flexGrow: 1, padding: medidas.margen, gap: 24 },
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
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  opcion: { width: '25%', alignItems: 'center', gap: 4 },
  circulo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nombreColor: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.nota },
  cuadro: {
    width: medidas.opcionAvatar,
    height: medidas.opcionAvatar,
    borderRadius: medidas.radioTarjeta,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nombreElegido: { fontFamily: fuentes.textoFuerte },
  // Dentro del scroll y no fijo: sobre el teclado taparía el campo.
  pie: { marginTop: 'auto', gap: 8 },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
}));
