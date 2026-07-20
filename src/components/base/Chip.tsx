/**
 * Chip —— 中性标签胶囊（surfaceAlt 底 + textMuted 字）。
 * 用于备忘标签。环境徽章（需带色）在 SettingsScreen 内联实现。
 */

import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from './Text';
import { theme } from '@/theme/theme';

interface Props {
  label: string;
  style?: StyleProp<ViewStyle>;
}

export function Chip({ label, style }: Props) {
  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.space.sm,
          paddingVertical: 2,
        },
        style,
      ]}
    >
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
    </View>
  );
}
