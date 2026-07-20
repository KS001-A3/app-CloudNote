/**
 * Card —— 卡片容器（surface 底 + 圆角 + 极淡阴影）。纯展示，不含交互。
 */

import { View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { theme } from '@/theme/theme';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, style }: Props) {
  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.lg,
          padding: theme.space.lg,
          ...theme.shadow.card,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
