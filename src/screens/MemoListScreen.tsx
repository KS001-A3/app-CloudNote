/**
 * MemoListScreen —— 备忘列表主页（v1.1 §3）。
 * 列表 + 搜索 + 空状态 + 右下 FAB 新建入口 + 设置入口。
 * D2：screen 调 memoUseCase 拿结果后显式刷新 store，store 不直接调 Repository。
 * 从 DI 取 memoUseCase（接口），不 import data 实现（C6）。
 * useFocusEffect：从 MemoEdit 保存/删除返回时刷新列表（替代纯 mount useEffect）。
 */

import { useCallback } from 'react';
import { FlatList, Pressable, View, type ListRenderItem } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Memo } from '@/domain/models';
import { useDeps } from '@/app/DepsProvider';
import { useMemoListStore } from '@/store/memoListStore';
import { Screen } from '@/components/base/Screen';
import { Text } from '@/components/base/Text';
import { TextInput } from '@/components/base/TextInput';
import { EmptyState } from '@/components/base/EmptyState';
import { MemoItem } from '@/components/MemoItem';
import { Fab } from '@/components/Fab';
import { theme } from '@/theme/theme';
import type { RootStackParamList } from '@/app/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'MemoList'>;

const HIT_SLOP = { top: 8, right: 8, bottom: 8, left: 8 };

export function MemoListScreen({ navigation }: Props) {
  const { memoUseCase } = useDeps();
  const memos = useMemoListStore((s) => s.memos);
  const search = useMemoListStore((s) => s.search);
  const loading = useMemoListStore((s) => s.loading);
  const setSearch = useMemoListStore((s) => s.setSearch);
  const setMemos = useMemoListStore((s) => s.setMemos);
  const setLoading = useMemoListStore((s) => s.setLoading);

  const load = useCallback(
    async (q: string) => {
      setLoading(true);
      try {
        const list = await memoUseCase.getAll(q.trim() ? { search: q.trim() } : undefined);
        setMemos(list);
      } finally {
        setLoading(false);
      }
    },
    [memoUseCase, setMemos, setLoading],
  );

  useFocusEffect(
    useCallback(() => {
      load(search);
    }, [load, search]),
  );

  const renderItem: ListRenderItem<Memo> = ({ item }) => (
    <MemoItem memo={item} onPress={(m) => navigation.navigate('MemoEdit', { memoId: m.id })} />
  );

  return (
    <Screen>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: theme.space.lg,
          paddingTop: theme.space.md,
          paddingBottom: theme.space.sm,
        }}
      >
        <Text variant="title">备忘</Text>
        <Pressable onPress={() => navigation.navigate('Settings')} hitSlop={HIT_SLOP}>
          <MaterialIcons name="settings" size={24} color={theme.colors.textMuted} />
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: theme.space.lg, paddingBottom: theme.space.sm }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.colors.surfaceAlt,
            borderRadius: theme.radius.md,
            paddingHorizontal: theme.space.md,
          }}
        >
          <MaterialIcons name="search" size={18} color={theme.colors.textFaint} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="搜索备忘..."
            style={{ flex: 1, marginLeft: theme.space.xs }}
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch('')} hitSlop={HIT_SLOP}>
              <MaterialIcons name="close" size={18} color={theme.colors.textFaint} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {loading && memos.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text variant="caption" color="textFaint">
            加载中...
          </Text>
        </View>
      ) : (
        <FlatList
          data={memos}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{
            paddingHorizontal: theme.space.lg,
            paddingBottom: 96,
            flexGrow: 1,
          }}
          ItemSeparatorComponent={() => <View style={{ height: theme.space.sm }} />}
          ListEmptyComponent={
            <EmptyState
              icon={search.length > 0 ? 'search' : 'note-add'}
              title={search.length > 0 ? '没有匹配的备忘' : '还没有备忘'}
              subtitle={search.length > 0 ? '换个关键词试试' : '点击右下角 + 新建第一条'}
            />
          }
        />
      )}

      <Fab onPress={() => navigation.navigate('MemoEdit', {})} />
    </Screen>
  );
}
