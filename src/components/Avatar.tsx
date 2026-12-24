import { Image, type ImageSourcePropType } from 'react-native';

import type { AvatarUsuario } from '../theme';

const imagenes: Record<AvatarUsuario, ImageSourcePropType> = {
  caballero: require('../../assets/avatares/caballero.png'),
  mago: require('../../assets/avatares/mago.png'),
  dragon: require('../../assets/avatares/dragon.png'),
  princesa: require('../../assets/avatares/princesa.png'),
  vikingo: require('../../assets/avatares/vikingo.png'),
  elfa: require('../../assets/avatares/elfa.png'),
  orco: require('../../assets/avatares/orco.png'),
  esqueleto: require('../../assets/avatares/esqueleto.png'),
};

/** Avatar decorativo: quien lo usa dice el nombre si hace falta. */
export function Avatar({ avatar, tamano }: { avatar: AvatarUsuario; tamano: number }) {
  return (
    <Image
      source={imagenes[avatar]}
      style={{ width: tamano, height: tamano }}
      // En Android, reducir al decodificar emborrona los píxeles.
      resizeMethod="scale"
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
