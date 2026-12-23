import { Redirect } from 'expo-router';

import { EstadoCarga } from '../components/EstadoCarga';
import { useCarga } from '../components/useCarga';
import { obtenerUltimoUsuario } from '../db';

export default function Inicio() {
  const { datos, error, reintentar } = useCarga(obtenerUltimoUsuario);
  if (datos === undefined) return <EstadoCarga error={error} onReintentar={reintentar} />;
  return <Redirect href={datos ? '/menu' : '/usuarios'} />;
}
