import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import type { CambioSerie, Serie } from '../db';
import { fuentes, medidas, tamanos } from '../theme';
import { BotonIcono } from './BotonIcono';
import { crearEstilos } from './estilos';
import { leerPeso, leerRepeticiones, mostrarNumero } from './numeros';

type Props = {
  serie: Serie;
  ejercicio: string;
  onCambio: (cambio: CambioSerie) => void;
  onBorrar: () => void;
};

export function FilaSerie({ serie, ejercicio, onCambio, onBorrar }: Props) {
  const styles = useStyles();
  // El texto es de la fila: una relectura no pisa lo que se está escribiendo.
  const [repeticiones, setRepeticiones] = useState(() => mostrarNumero(serie.repeticiones));
  const [peso, setPeso] = useState(() => mostrarNumero(serie.peso));
  const deQue = `la serie ${serie.numero} de ${ejercicio}`;

  return (
    <View style={styles.fila}>
      <Text style={styles.numero}>{serie.numero}</Text>
      <TextInput
        accessibilityLabel={`Repeticiones de ${deQue}`}
        value={repeticiones}
        onChangeText={(texto) => {
          const valor = leerRepeticiones(texto);
          if (valor === undefined) return;
          setRepeticiones(texto);
          onCambio({ repeticiones: valor });
        }}
        keyboardType="number-pad"
        style={styles.campo}
      />
      <TextInput
        accessibilityLabel={`Peso en kilos de ${deQue}`}
        value={peso}
        onChangeText={(texto) => {
          const valor = leerPeso(texto);
          if (valor === undefined) return;
          setPeso(texto.replace('.', ','));
          onCambio({ peso: valor });
        }}
        keyboardType="decimal-pad"
        style={styles.campo}
      />
      <BotonIcono
        icono="cerrar"
        etiqueta={`Borrar serie ${serie.numero} de ${ejercicio}`}
        onPress={onBorrar}
      />
    </View>
  );
}

const useStyles = crearEstilos((colores) => ({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  numero: {
    width: medidas.columnaSerie,
    color: colores.tinta,
    fontFamily: fuentes.titulo,
    fontSize: tamanos.cifra,
    textAlign: 'center',
  },
  campo: {
    flex: 1,
    // Sin esto, el ancho propio del campo impide que se estreche.
    minWidth: 0,
    height: medidas.zonaTactil,
    borderWidth: 1.5,
    borderColor: colores.bordeCampo,
    borderRadius: medidas.radioCampo,
    padding: 0,
    color: colores.tinta,
    fontFamily: fuentes.titulo,
    fontSize: tamanos.cifra,
    textAlign: 'center',
  },
}));
