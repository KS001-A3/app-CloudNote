/**
 * Fab —— 右下浮动新建按钮（主色圆 + 浮阴影）。新建入口（v1.1 §3）。
 */

import { Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { theme } from '@/theme/theme';

interface Props {
  iconName?: string;
  onPress?: () => void;
}

export function Fab({ iconName = 'add', onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        position: 'absolute',
        right: theme.space.lg,
        bottom: theme.space.xl,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: pressed ? theme.colors.primaryActive : theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        ...theme.shadow.floating,
      })}
    >
      <MaterialIcons name={iconName as never} size={28} color="#FFFFFF" />
    </Pressable>
  );
}
