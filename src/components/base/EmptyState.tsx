/**
 * EmptyState —— 空状态引导（图标 + 标题 + 副标题）。demo「能看」关键，不能白屏。
 */

import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Text } from './Text';
import { theme } from '@/theme/theme';

interface Props {
  icon?: string;
  title: string;
  subtitle?: string;
}

export function EmptyState({ icon = 'note-add', title, subtitle }: Props) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: theme.space.xl,
      }}
    >
      <MaterialIcons name={icon as never} size={56} color={theme.colors.textFaint} />
      <Text variant="subtitle" style={{ marginTop: theme.space.lg, textAlign: 'center' }}>
        {title}
      </Text>
      {subtitle ? (
        <Text
          variant="caption"
          color="textMuted"
          style={{ marginTop: theme.space.xs, textAlign: 'center' }}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
