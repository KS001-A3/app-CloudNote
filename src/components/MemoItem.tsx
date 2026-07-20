/**
 * MemoItem —— 备忘卡片（业务组件）。标题/摘要/时间/标签 chips/置顶+提醒标记。
 */

import { Pressable, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { Memo } from '@/domain/models';
import { Card } from './base/Card';
import { Text } from './base/Text';
import { Chip } from './base/Chip';
import { theme } from '@/theme/theme';
import { formatMemoTime } from '@/utils/time';

interface Props {
  memo: Memo;
  onPress?: (memo: Memo) => void;
}

export function MemoItem({ memo, onPress }: Props) {
  const remindAt = memo.remindAt;
  return (
    <Pressable onPress={() => onPress?.(memo)}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          {memo.pinned ? (
            <MaterialIcons
              name="push-pin"
              size={16}
              color={theme.colors.pinned}
              style={{ marginTop: 3, marginRight: theme.space.xs }}
            />
          ) : null}
          <View style={{ flex: 1 }}>
            <Text variant="subtitle" numberOfLines={1}>
              {memo.title || '无标题'}
            </Text>
            {memo.content.length > 0 ? (
              <Text
                variant="body"
                color="textMuted"
                numberOfLines={2}
                style={{ marginTop: theme.space.xs }}
              >
                {memo.content}
              </Text>
            ) : null}
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: theme.space.md,
            gap: theme.space.xs,
            flexWrap: 'wrap',
          }}
        >
          <Text variant="caption" color="textFaint">
            {formatMemoTime(memo.updatedAt)}
          </Text>
          {remindAt !== null ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <MaterialIcons name="notifications" size={13} color={theme.colors.primary} />
              <Text variant="caption" color="primary">
                {formatMemoTime(remindAt)}
              </Text>
            </View>
          ) : null}
          {memo.tags.map((t) => (
            <Chip key={t} label={t} />
          ))}
        </View>
      </Card>
    </Pressable>
  );
}
