import { Text, View } from 'react-native';

import type { CambioSerie, EjercicioEnCurso, Marca } from '../db';
import { fuentes, medidas, tamanos } from '../theme';
import { Boton } from './Boton';
import { BotonIcono } from './BotonIcono';
import { crearEstilos, useColores } from './estilos';
import { fechaCorta } from './fecha';
import { FilaSerie } from './FilaSerie';
import { textoSeries } from './numeros';

type Props = {
  ejercicio: EjercicioEnCurso;
  ultimaVez?: Marca;
  onCambio: (serieId: string, cambio: CambioSerie) => void;
  onBorrarSerie: (serieId: string) => void;
  onAnadirSerie: () => void;
  onQuitar: () => void;
  onDescanso: () => void;
};

export function TarjetaEjercicio({
  ejercicio,
  ultimaVez,
  onCambio,
  onBorrarSerie,
  onAnadirSerie,
  onQuitar,
  onDescanso,
}: Props) {
  const styles = useStyles();
  const colores = useColores();
  return (
    <View style={styles.tarjeta}>
      <View style={styles.cabecera}>
        <Text accessibilityRole="header" style={styles.nombre}>
          {ejercicio.nombre}
        </Text>
        <BotonIcono
          icono="papelera"
          etiqueta={`Quitar ${ejercicio.nombre}`}
          color={colores.textoSuave}
          onPress={onQuitar}
        />
        <BotonIcono
          icono="reloj"
          etiqueta={`Iniciar descanso en ${ejercicio.nombre}`}
          onPress={onDescanso}
        />
      </View>
      {ultimaVez && (
        <Text style={styles.ultimaVez}>
          Última vez, {fechaCorta(ultimaVez.inicio)}: {textoSeries(ultimaVez.series)}
        </Text>
      )}
      <View style={styles.columnas}>
        <Text style={[styles.columna, styles.columnaSerie]}>Serie</Text>
        <Text style={[styles.columna, styles.columnaCampo]}>Repeticiones</Text>
        <Text style={[styles.columna, styles.columnaCampo]}>Peso (kg)</Text>
        <View style={styles.hueco} />
      </View>
      {ejercicio.series.map((serie) => (
        <FilaSerie
          key={serie.id}
          serie={serie}
          ejercicio={ejercicio.nombre}
          onCambio={(cambio) => onCambio(serie.id, cambio)}
          onBorrar={() => onBorrarSerie(serie.id)}
        />
      ))}
      <Boton texto="Añadir serie" icono="mas" variante="texto" onPress={onAnadirSerie} />
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  tarjeta: { gap: 8, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colores.linea },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nombre: {
    flex: 1,
    color: colores.tinta,
    fontFamily: fuentes.tituloFuerte,
    fontSize: tamanos.tituloSeccion,
  },
  ultimaVez: { color: colores.textoSuave, fontFamily: fuentes.texto, fontSize: tamanos.nota },
  columnas: { flexDirection: 'row', gap: 8 },
  columna: {
    color: colores.textoSuave,
    fontFamily: fuentes.texto,
    fontSize: tamanos.columna,
    textAlign: 'center',
  },
  columnaSerie: { width: medidas.columnaSerie },
  columnaCampo: { flex: 1 },
  hueco: { width: medidas.zonaTactil },
}));
