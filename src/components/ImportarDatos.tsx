import { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import {
  importarDatos,
  prepararImportacion,
  type Exportacion,
  type ResumenImportacion,
} from '../db';
import { sincronizarAviso } from '../lib/descanso';
import { elegirExportacion } from '../lib/importar';
import { fuentes, medidas, tamanos } from '../theme';
import { Boton } from './Boton';
import { DialogoConfirmacion } from './DialogoConfirmacion';
import { crearEstilos, useColores } from './estilos';
import { fechaCorta } from './fecha';

const MAXIMO_EN_LISTA = 6;

const erroresArchivo = {
  noValido: 'Este archivo no es de simpleGym o está dañado. No se ha cambiado nada.',
  versionNueva: 'Este archivo es de una versión más nueva de simpleGym. Actualiza la app.',
};
const falloImportar =
  'No se han podido importar los datos. No se ha cambiado nada. Inténtalo de nuevo.';
const erroresNombre = {
  vacio: 'Escribe un nombre',
  repetido: 'Ya hay un usuario con ese nombre',
};

// De ISO en UTC a la hora local 'YYYY-MM-DDTHH:mm:ss' que entiende `fechaCorta`.
function horaLocal(iso: string) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

/** "a, b y c", con "y N más" si hay ocultos. */
function enumerar(visibles: string[], ocultos: number) {
  const partes = ocultos > 0 ? [...visibles, `${ocultos} más`] : visibles;
  return partes.length > 1
    ? `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
    : partes[0];
}

type Pendiente = { datos: Exportacion; resumen: ResumenImportacion; cambiado?: boolean };

type Props = {
  texto: string;
  /** Antes de abrir el selector de archivos. */
  antes?: () => void;
  onImportado: () => void;
};

export function ImportarDatos({ texto, antes, onImportado }: Props) {
  const styles = useStyles();
  const [pendiente, setPendiente] = useState<Pendiente>();
  const [nombre, setNombre] = useState('');
  const [errorNombre, setErrorNombre] = useState<string>();
  const [fallo, setFallo] = useState<string>();
  const [hecho, setHecho] = useState<string>();
  const ocupado = useRef(false);

  const ejecutar = async (tarea: () => Promise<void>) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setFallo(undefined);
    try {
      await tarea();
    } catch {
      setPendiente(undefined);
      setFallo(falloImportar);
    } finally {
      ocupado.current = false;
    }
  };

  const escribir = async ({ datos, resumen, cambiado }: Pendiente) => {
    const resultado = await importarDatos(
      datos,
      resumen.nombreOcupado ? nombre : datos.usuario.nombre,
      resumen.visto
    );
    if (resultado.ok) {
      setPendiente(undefined);
      sincronizarAviso(resultado.usuario.id).catch(() => {});
      onImportado();
      setHecho(`Datos de ${resultado.usuario.nombre} importados.`);
    } else if (resultado.error === 'cambiado') {
      setPendiente({ datos, resumen: await prepararImportacion(datos), cambiado: true });
    } else if (resultado.error === 'noValido') {
      setPendiente(undefined);
      setFallo(erroresArchivo.noValido);
    } else {
      // El nombre puede haberse ocupado sin diálogo abierto: se abre para pedir otro.
      setPendiente({ datos, resumen: { ...resumen, nombreOcupado: true }, cambiado });
      setErrorNombre(erroresNombre[resultado.error]);
    }
  };

  const elegir = () =>
    ejecutar(async () => {
      setHecho(undefined);
      antes?.();
      const eleccion = await elegirExportacion();
      if (!eleccion) return;
      if (!eleccion.ok) {
        setFallo(erroresArchivo[eleccion.error]);
        return;
      }
      const { datos } = eleccion;
      const resumen = await prepararImportacion(datos);
      setNombre('');
      setErrorNombre(undefined);
      if (!resumen.actual && !resumen.nombreOcupado) await escribir({ datos, resumen });
      else setPendiente({ datos, resumen });
    });

  return (
    <View style={styles.bloque}>
      {fallo && (
        <Text accessibilityRole="alert" style={styles.error}>
          {fallo}
        </Text>
      )}
      {hecho && (
        <Text accessibilityRole="alert" style={styles.texto}>
          {hecho}
        </Text>
      )}
      <Boton texto={texto} variante="contorno" icono="importar" onPress={elegir} />
      {pendiente && (
        <Dialogo
          {...pendiente}
          nombre={nombre}
          errorNombre={errorNombre}
          onNombre={(nuevo) => {
            setNombre(nuevo);
            setErrorNombre(undefined);
          }}
          onConfirmar={() => ejecutar(() => escribir(pendiente))}
          onCancelar={() => {
            // Mientras escribe no se cierra.
            if (!ocupado.current) setPendiente(undefined);
          }}
        />
      )}
    </View>
  );
}

type PropsDialogo = Pendiente & {
  nombre: string;
  errorNombre?: string;
  onNombre: (nombre: string) => void;
  onConfirmar: () => void;
  onCancelar: () => void;
};

function Dialogo({
  datos,
  resumen,
  cambiado,
  nombre,
  errorNombre,
  onNombre,
  onConfirmar,
  onCancelar,
}: PropsDialogo) {
  const styles = useStyles();
  const colores = useColores();
  const { actual, visto, masAntiguo, entrenamientosPerdidos, ejerciciosPerdidos } = resumen;
  const entrenamientos = entrenamientosPerdidos.length;
  const ejercicios = ejerciciosPerdidos.length;
  const pierde = masAntiguo || entrenamientos > 0 || ejercicios > 0;

  const titulo = masAntiguo
    ? 'El archivo es más antiguo que los datos del móvil'
    : actual
      ? `¿Sustituir los datos de ${actual.nombre}?`
      : resumen.nombreOcupado
        ? 'Elige otro nombre'
        : `¿Importar los datos de ${datos.usuario.nombre}?`;

  const archivo = horaLocal(datos.usuario.ultimoCambio);
  const movil = visto ? horaLocal(visto) : '';
  const mismoDia = archivo.slice(0, 10) === movil.slice(0, 10);
  const cuando = (local: string) =>
    mismoDia ? `${fechaCorta(local)}, ${local.slice(11, 16)}` : fechaCorta(local);

  return (
    <DialogoConfirmacion
      visible
      titulo={titulo}
      textoConfirmar={
        pierde ? 'Importar y perder esos datos' : actual ? 'Sustituir datos' : 'Importar'
      }
      onConfirmar={onConfirmar}
      onCancelar={onCancelar}
    >
      {cambiado && (
        <Text accessibilityRole="alert" style={styles.error}>
          Los datos han cambiado mientras tanto. Revísalos antes de continuar.
        </Text>
      )}
      {masAntiguo && (
        <View style={styles.fechas}>
          <View accessible style={[styles.recuadro, styles.recuadroArchivo]}>
            <Text style={styles.texto}>Archivo</Text>
            <Text style={styles.fecha}>{cuando(archivo)}</Text>
          </View>
          <View accessible style={[styles.recuadro, styles.recuadroMovil]}>
            <Text style={[styles.texto, styles.claro]}>Este móvil</Text>
            <Text style={[styles.fecha, styles.claro]}>{cuando(movil)}</Text>
          </View>
        </View>
      )}
      {actual && (
        <Text style={styles.texto}>
          Los datos de {actual.nombre} se sustituyen por los del archivo. No se puede deshacer.
        </Text>
      )}
      {actual && entrenamientos > 0 && (
        <Text style={styles.texto}>
          {actual.nombre} perderá {entrenamientos}{' '}
          {entrenamientos === 1 ? 'entrenamiento' : 'entrenamientos'}:{' '}
          {enumerar(
            entrenamientosPerdidos.slice(-MAXIMO_EN_LISTA).map(fechaCorta),
            entrenamientos - MAXIMO_EN_LISTA
          )}
          .
        </Text>
      )}
      {actual && ejercicios > 0 && (
        <Text style={styles.texto}>
          {actual.nombre} perderá {ejercicios} {ejercicios === 1 ? 'ejercicio' : 'ejercicios'}:{' '}
          {enumerar(
            ejerciciosPerdidos.slice(0, MAXIMO_EN_LISTA),
            ejercicios - MAXIMO_EN_LISTA
          )}
          .
        </Text>
      )}
      {resumen.conservaEnCurso && (
        <Text style={styles.texto}>Su entrenamiento en curso se conserva.</Text>
      )}
      {resumen.nombreOcupado && (
        <View style={styles.bloque}>
          <Text style={styles.texto}>
            Ya hay otro usuario que se llama {datos.usuario.nombre}. Escribe otro nombre para los
            datos del archivo.
          </Text>
          <TextInput
            accessibilityLabel="Nombre"
            placeholder="Nombre"
            placeholderTextColor={colores.textoSuave}
            value={nombre}
            onChangeText={onNombre}
            maxLength={30}
            style={styles.campo}
          />
          {errorNombre && (
            <Text accessibilityRole="alert" style={styles.error}>
              {errorNombre}
            </Text>
          )}
        </View>
      )}
    </DialogoConfirmacion>
  );
}

const useStyles = crearEstilos((colores) => ({
  bloque: { gap: 8 },
  texto: { color: colores.tinta, fontFamily: fuentes.texto, fontSize: tamanos.texto },
  error: { color: colores.error, fontFamily: fuentes.textoMedio, fontSize: tamanos.texto },
  fechas: { flexDirection: 'row', gap: 12 },
  recuadro: { flex: 1, borderRadius: medidas.radio, paddingVertical: 12, paddingHorizontal: 14 },
  recuadroArchivo: { backgroundColor: colores.fondoSuave },
  recuadroMovil: { backgroundColor: colores.tinta },
  claro: { color: colores.fondo },
  fecha: {
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloDialogo,
  },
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
}));
