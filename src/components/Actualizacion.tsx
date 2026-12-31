import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Text, View } from 'react-native';

import {
  abrirAjuste,
  descargarEInstalar,
  puedeInstalar,
  type Version,
} from '../lib/actualizar';
import { fuentes, medidas, tamanos } from '../theme';
import { DialogoConfirmacion } from './DialogoConfirmacion';
import { crearEstilos } from './estilos';
import { mostrarNumero } from './numeros';

type Fase = 'aviso' | 'permiso' | 'descargando' | 'error' | 'enCurso';

const TITULOS: Record<Fase, string> = {
  aviso: 'Hay una versión nueva',
  permiso: 'Falta un permiso',
  descargando: 'Actualizando',
  error: 'No se ha podido actualizar',
  enCurso: 'Entrenamiento en curso',
};

/** Las novedades llegan en markdown: se quitan las marcas más habituales. */
function sinMarcas(texto: string) {
  return texto
    .replace(/\r/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^[ \t]*(#{1,6}|>)[ \t]*/gm, '')
    .replace(/^([ \t]*)[-*+][ \t]+/gm, '$1• ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`/g, '')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .trim();
}

type Props = {
  version: Version;
  /** Antes de empezar a actualizar. */
  antes?: () => void;
  onCerrar: () => void;
};

export function Actualizacion({ version, antes, onCerrar }: Props) {
  const styles = useStyles();
  const [fase, setFase] = useState<Fase>('aviso');
  const [porcentaje, setPorcentaje] = useState(0);
  const ocupado = useRef(false);
  const instalando = porcentaje === 100;

  // Al volver de los ajustes de Android.
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active' && puedeInstalar()) {
        setFase((actual) => (actual === 'permiso' ? 'aviso' : actual));
      }
    });
    return () => suscripcion.remove();
  }, []);

  // TalkBack no lee solo el avance: se anuncia cada cuarto.
  const cuarto = Math.floor(porcentaje / 25) * 25;
  useEffect(() => {
    if (cuarto > 0 && cuarto < 100) {
      AccessibilityInfo.announceForAccessibility(`${cuarto} % descargado`);
    }
  }, [cuarto]);

  const actualizar = async () => {
    if (ocupado.current) return;
    ocupado.current = true;
    try {
      antes?.();
      if (!puedeInstalar()) {
        setFase('permiso');
        return;
      }
      setPorcentaje(0);
      setFase('descargando');
      const resultado = await descargarEInstalar(version, (parte) =>
        setPorcentaje(Math.floor(parte * 100))
      );
      if (resultado === 'instalada') onCerrar();
      else setFase(resultado === 'enCurso' ? 'enCurso' : 'aviso');
    } catch {
      setFase('error');
    } finally {
      ocupado.current = false;
    }
  };

  const cerrar = () => {
    // Mientras descarga o instala no se cierra.
    if (fase !== 'descargando') onCerrar();
  };

  const botones = {
    aviso: { textoConfirmar: 'Actualizar', textoCancelar: 'Ahora no', onConfirmar: actualizar },
    permiso: {
      textoConfirmar: 'Abrir ajustes',
      textoCancelar: 'Ahora no',
      onConfirmar: abrirAjuste,
    },
    descargando: { textoCancelar: null, onConfirmar: actualizar },
    error: { textoConfirmar: 'Reintentar', textoCancelar: 'Ahora no', onConfirmar: actualizar },
    enCurso: { textoConfirmar: 'Cerrar', textoCancelar: null, onConfirmar: onCerrar },
  }[fase];

  return (
    <DialogoConfirmacion visible titulo={TITULOS[fase]} onCancelar={cerrar} {...botones}>
      {fase === 'aviso' && (
        <>
          <Text style={styles.dato}>
            Versión {version.version} · {mostrarNumero(Math.round(version.tamano / 1e5) / 10)} MB
          </Text>
          <Text style={styles.texto}>{sinMarcas(version.novedades)}</Text>
        </>
      )}
      {fase === 'permiso' && (
        <Text accessibilityRole="alert" style={styles.texto}>
          Para actualizar, Android pide que permitas a simpleGym instalar aplicaciones.
        </Text>
      )}
      {fase === 'descargando' && (
        <>
          <Text accessibilityLiveRegion="polite" style={styles.texto}>
            {instalando ? 'Instalando…' : 'Descargando…'}
          </Text>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Descarga"
            accessibilityValue={{ min: 0, max: 100, now: porcentaje }}
            style={styles.barra}
          >
            <View style={[styles.avance, { width: `${porcentaje}%` }]} />
          </View>
          <Text style={styles.dato}>{porcentaje} %</Text>
        </>
      )}
      {fase === 'error' && (
        <Text accessibilityRole="alert" style={styles.error}>
          No se ha podido descargar o instalar. Revisa la conexión e inténtalo de nuevo.
        </Text>
      )}
      {fase === 'enCurso' && (
        <Text accessibilityRole="alert" style={styles.texto}>
          Termina o descarta el entrenamiento en curso para actualizar.
        </Text>
      )}
    </DialogoConfirmacion>
  );
}

const useStyles = crearEstilos((colores) => ({
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  dato: { color: colores.textoSuave, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
  barra: {
    height: medidas.lineaDescanso,
    borderRadius: medidas.lineaDescanso / 2,
    overflow: 'hidden',
    backgroundColor: colores.linea,
  },
  avance: { height: '100%', backgroundColor: colores.tinta },
}));
