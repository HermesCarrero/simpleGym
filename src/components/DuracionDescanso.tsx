import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Pressable, Text, View } from 'react-native';

import { guardarDuracionDescanso, type Usuario } from '../db';
import { coloresUsuario, fijos, fuentes, medidas, tamanos } from '../theme';
import { Boton } from './Boton';
import { crearEstilos } from './estilos';
import { minutos } from './numeros';
import { Rueda } from './Rueda';

const RAPIDOS = [60, 90, 120, 180];
// Sin cambios durante este tiempo, la rueda se da por parada.
const PARADA_MS = 300;

export type DuracionDescansoRef = { guardarPendiente: () => void };

type Props = { usuario: Usuario; inicial: number; ref?: Ref<DuracionDescansoRef> };

export function DuracionDescanso({ usuario, inicial, ref }: Props) {
  const styles = useStyles();
  // Se pone al día al parar la rueda: repintar mientras gira la hace ir a saltos.
  const [segundos, setSegundos] = useState(inicial);
  const [recolocar, setRecolocar] = useState(0);
  const [fallo, setFallo] = useState(false);
  const elegido = useRef(inicial);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const porGuardar = useRef(false);

  const guardar = () => {
    clearTimeout(espera.current);
    porGuardar.current = false;
    // 0:00 no vale: se queda la última duración guardada.
    if (elegido.current === 0) return;
    setFallo(false);
    guardarDuracionDescanso(usuario.id, elegido.current).catch(() => setFallo(true));
  };

  const cambiar = (nuevo: number) => {
    elegido.current = nuevo;
    porGuardar.current = true;
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      setSegundos(elegido.current);
      guardar();
    }, PARADA_MS);
  };

  // Para que exportar lleve la duración recién girada.
  useImperativeHandle(ref, () => ({
    guardarPendiente: () => {
      if (!porGuardar.current) return;
      setSegundos(elegido.current);
      guardar();
    },
  }));

  // Al salir justo después de girar, se guarda sin esperar.
  useEffect(
    () => () => {
      if (porGuardar.current) guardar();
    },
    // Solo al desmontar; `guardar` no depende de nada que cambie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const color = coloresUsuario[usuario.color];

  return (
    <View style={styles.bloque}>
      <Text accessibilityRole="header" style={styles.titulo}>
        Descanso entre series
      </Text>
      <View style={styles.ruedas}>
        <Rueda
          valor={Math.floor(segundos / 60)}
          recolocar={recolocar}
          maximo={99}
          unidad="min"
          etiqueta="Minutos"
          onCambio={(min) => cambiar(min * 60 + (elegido.current % 60))}
        />
        <Rueda
          valor={segundos % 60}
          recolocar={recolocar}
          maximo={59}
          unidad="s"
          etiqueta="Segundos"
          onCambio={(s) => cambiar(elegido.current - (elegido.current % 60) + s)}
        />
      </View>
      {segundos === 0 && (
        <Text accessibilityRole="alert" style={styles.error}>
          El descanso debe durar al menos 1 segundo.
        </Text>
      )}
      {fallo && (
        <>
          <Text accessibilityRole="alert" style={styles.error}>
            No se ha podido guardar la duración del descanso.
          </Text>
          <Boton texto="Reintentar" variante="contorno" onPress={guardar} />
        </>
      )}
      <View style={styles.rapidos}>
        {RAPIDOS.map((rapido) => {
          const activo = rapido === segundos;
          return (
            <Pressable
              key={rapido}
              accessibilityRole="button"
              accessibilityState={{ selected: activo }}
              onPress={() => {
                elegido.current = rapido;
                setSegundos(rapido);
                setRecolocar((n) => n + 1);
                guardar();
              }}
              style={({ pressed }) => [
                styles.rapido,
                activo && { backgroundColor: color, borderColor: color },
                pressed && styles.pulsado,
              ]}
            >
              <Text style={[styles.textoRapido, activo && styles.textoActivo]}>
                {minutos(rapido)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.nota}>Se usa en todos los ejercicios de {usuario.nombre}.</Text>
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  bloque: { gap: 16 },
  titulo: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloSeccion,
  },
  ruedas: { flexDirection: 'row', gap: 16 },
  rapidos: { flexDirection: 'row', gap: 8 },
  rapido: {
    flex: 1,
    height: medidas.zonaTactil,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: medidas.radio,
    borderWidth: 1.5,
    borderColor: colores.bordeCampo,
  },
  pulsado: { opacity: 0.7 },
  textoRapido: { color: colores.tinta, fontFamily: fuentes.textoFuerte, fontSize: tamanos.rapido },
  textoActivo: { color: fijos.blanco },
  nota: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.nota },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
}));
