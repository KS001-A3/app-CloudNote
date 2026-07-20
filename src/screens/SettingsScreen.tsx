/**
 * SettingsScreen —— 设置页（v1.1 §3）。
 * 环境标签（颜色 chip 区分 dev/staging/prod）+ appName + 版本号。V1.0 不做主题切换。
 * 从 DI 取 config（不碰 data/integrations，C6）。
 */

import { View } from 'react-native';
import { useDeps } from '@/app/DepsProvider';
import { Screen } from '@/components/base/Screen';
import { Text } from '@/components/base/Text';
import { theme } from '@/theme/theme';
import type { AppEnv } from '@/config';

const ENV_LABEL: Record<AppEnv, string> = {
  development: '开发',
  staging: '预发',
  production: '生产',
};

export function SettingsScreen() {
  const { config } = useDeps();
  const env = config.env;
  return (
    <Screen style={{ padding: theme.space.lg }}>
      <Text variant="title">设置</Text>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: theme.space.xl,
          gap: theme.space.sm,
        }}
      >
        <View
          style={{
            backgroundColor: theme.envColor[env],
            borderRadius: theme.radius.pill,
            paddingHorizontal: theme.space.md,
            paddingVertical: theme.space.xs,
          }}
        >
          <Text variant="caption" weight="semibold" style={{ color: '#FFFFFF' }}>
            {ENV_LABEL[env]}
          </Text>
        </View>
        <Text variant="body" color="textMuted">
          {config.appName}
        </Text>
      </View>

      <View
        style={{
          marginTop: theme.space.xxl,
          paddingTop: theme.space.lg,
          borderTopColor: theme.colors.divider,
          borderTopWidth: 1,
        }}
      >
        <Text variant="caption" color="textFaint">
          版本 1.0.0 · V1.0 demo
        </Text>
      </View>
    </Screen>
  );
}
