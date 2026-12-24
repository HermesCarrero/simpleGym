import { EstadoCarga } from '../../components/EstadoCarga';
import { FormularioUsuario } from '../../components/FormularioUsuario';
import { useCarga } from '../../components/useCarga';
import { crearUsuario, listarUsuarios } from '../../db';
import { coloresUsuario, type ColorUsuario } from '../../theme';

export default function NuevoUsuario() {
  const { datos: usuarios, error, reintentar } = useCarga(listarUsuarios);
  if (usuarios === undefined) return <EstadoCarga error={error} onReintentar={reintentar} />;

  const todos = Object.keys(coloresUsuario) as ColorUsuario[];
  const libre = todos.find((color) => !usuarios.some((usuario) => usuario.color === color));
  return (
    <FormularioUsuario
      titulo="Nuevo usuario"
      textoGuardar="Crear usuario"
      inicial={{ nombre: '', color: libre ?? todos[0], avatar: null }}
      onGuardar={crearUsuario}
    />
  );
}
