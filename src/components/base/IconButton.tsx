/**
 * IconButton —— 圆形图标按钮（用于 header 操作等）。
 */

import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '@/theme/theme';

interface Props {
  name: string;
  size?: number;
  color?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({ name, size = 24, color, onPress, style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.5 : 1,
        },
        style,
      ]}
    >
      <MaterialIcons name={name as never} size={size} color={color ?? theme.colors.text} />
    </Pressable>
  );
}
