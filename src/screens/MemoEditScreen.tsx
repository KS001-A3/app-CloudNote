/**
 * MemoEditScreen —— 编辑/新建页（v1.1 §3）。
 * 标题/内容/标签编辑 + 手动保存 + 删除确认（Alert）+ 提醒切片（DateTimePicker 设提醒
 * + scheduleReminderUseCase 编排）+ 返回未保存提示（beforeRemove 拦截）。
 * D2：表单是 screen 本地状态 → useState（不进 store）；保存走 memoUseCase +
 * scheduleReminderUseCase（接口，不 import data 实现，C6）。
 * 新建 id 由调用方生成（uuid v4，§4.1）；editing 时 getById 载入并保留 createdAt/pinned/remindAt。
 *
 * remindAt 事务（§5.1 D5 / Finding A）：memoUseCase.save 保留【旧】remindAt，
 * 由 scheduleReminderUseCase.execute 负责 cancel旧→schedule新→持久化新值——
 * 这样 execute 失败时 DB 保持旧 remindAt（与闹铃一致），不出现「DB 显示有提醒但闹铃已取消」。
 * 权限引导（§5.2 前端）：设提醒前 ensurePermission，被拒引导去系统设置。
 */

import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import type { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { v4 as uuidv4 } from 'uuid';
import type { Memo } from '@/domain/models';
import {
  AlarmScheduleFailedError,
  InvalidReminderTimeError,
  MemoNotFoundError,
} from '@/domain/errors';
import { useDeps } from '@/app/DepsProvider';
import { Screen } from '@/components/base/Screen';
import { Text } from '@/components/base/Text';
import { TextInput } from '@/components/base/TextInput';
import { Chip } from '@/components/base/Chip';
import { theme } from '@/theme/theme';
import type { RootStackParamList } from '@/app/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'MemoEdit'>;

const TAG_HIT_SLOP = { top: 6, right: 6, bottom: 6, left: 6 };

/** 提醒绝对时间标签（编辑页显示精确时间；列表页 MemoItem 用 formatMemoTime 相对时间）。 */
function formatReminderAbsolute(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
}

/** DateTimePicker 草稿默认值：已有提醒用旧值，否则取下一个整点（合理的未来默认）。 */
function defaultDraft(from: number | null): Date {
  if (from) return new Date(from);
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(0);
  d.setHours(d.getHours() + 1);
  return d;
}

function mergeDate(base: Date, picked: Date): Date {
  const r = new Date(base);
  r.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
  return r;
}

function mergeTime(base: Date, picked: Date): Date {
  const r = new Date(base);
  r.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
  return r;
}

export function MemoEditScreen({ navigation, route }: Props) {
  const { memoUseCase, scheduleReminderUseCase, alarmService } = useDeps();
  const memoId = route.params?.memoId;
  const isEditing = Boolean(memoId);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [remindAt, setRemindAt] = useState<number | null>(null);
  const [existing, setExisting] = useState<Memo | null>(null);
  const [loaded, setLoaded] = useState(!isEditing);
  const [saving, setSaving] = useState(false);

  // DateTimePicker 两步选（date→time）：Android 模态对话框「选日期→自动进时间」跨平台安全。
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
  const [draftDate, setDraftDate] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!memoId) return;
    let cancelled = false;
    memoUseCase.getById(memoId).then((m) => {
      if (cancelled || !m) return;
      setTitle(m.title);
      setContent(m.content);
      setTags(m.tags);
      setRemindAt(m.remindAt);
      setExisting(m);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [memoId, memoUseCase]);

  // 未保存检测：保存成功后用 savedRef 短路，避免保存完返回误弹「放弃更改」。
  // hasUnsavedChanges 是布尔原语，仅脏态翻转时变化（首次编辑 false→true 后每键仍 true），
  // 进 deps 只在翻转时重订阅 beforeRemove，非每键重订阅。savedRef 只在事件 handler 写（不踩 react-hooks/refs）。
  const savedRef = useRef(false);
  const hasUnsavedChanges = (() => {
    if (!isEditing) {
      return (
        title.trim().length > 0 ||
        content.trim().length > 0 ||
        tags.length > 0 ||
        remindAt !== null
      );
    }
    if (!existing) return false;
    return (
      title !== existing.title ||
      content !== existing.content ||
      tags.length !== existing.tags.length ||
      tags.some((t, i) => t !== existing.tags[i]) ||
      remindAt !== existing.remindAt
    );
  })();

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (savedRef.current || !hasUnsavedChanges) return;
      e.preventDefault();
      Alert.alert('放弃更改？', '你有未保存的修改，确定离开吗？', [
        { text: '继续编辑', style: 'cancel', onPress: () => {} },
        {
          text: '放弃',
          style: 'destructive',
          onPress: () => navigation.dispatch(e.data.action),
        },
      ]);
    });
    return unsubscribe;
  }, [navigation, hasUnsavedChanges]);

  const addTag = () => {
    const t = tagDraft.trim();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagDraft('');
  };

  const removeTag = (t: string) => setTags(tags.filter((x) => x !== t));

  const openPicker = () => {
    setDraftDate(defaultDraft(remindAt));
    setPickerMode('date');
    setShowPicker(true);
  };

  const onPickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (event.type === 'dismissed') {
      setShowPicker(false);
      return;
    }
    if (pickerMode === 'date') {
      if (selected) setDraftDate((prev) => mergeDate(prev, selected));
      setPickerMode('time'); // 选定日期 → 进时间选择
      return;
    }
    // time
    setShowPicker(false);
    if (selected) {
      const merged = mergeTime(draftDate, selected);
      setDraftDate(merged);
      setRemindAt(merged.getTime());
    }
  };

  const handleSaveError = (err: unknown) => {
    if (err instanceof InvalidReminderTimeError) {
      Alert.alert('提醒时间无效', '请选择未来的时间。');
    } else if (err instanceof AlarmScheduleFailedError) {
      Alert.alert('提醒设置失败', '未能设置提醒，请稍后重试。备忘内容已保存。');
    } else if (err instanceof MemoNotFoundError) {
      Alert.alert('保存失败', '该备忘可能已被删除。');
    } else {
      Alert.alert('保存失败', '发生未知错误，请重试。');
    }
  };

  const handleSave = async () => {
    if (!title.trim() && !content.trim()) {
      savedRef.current = true;
      navigation.goBack();
      return;
    }
    setSaving(true);
    try {
      const now = Date.now();
      const memo: Memo = {
        id: memoId ?? uuidv4(),
        title: title.trim(),
        content: content.trim(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        pinned: existing?.pinned ?? false,
        tags,
        remindAt: existing?.remindAt ?? null, // 保留旧值；execute 负责设新值（Finding A 事务）
        repeatRule: null,
        weather: null,
        calendarEventId: null,
      };
      await memoUseCase.save(memo);

      // 提醒变更走 scheduleReminderUseCase（cancel旧→schedule新→save）；未变更不重排。
      const oldRemindAt = existing?.remindAt ?? null;
      if (remindAt !== oldRemindAt) {
        if (remindAt !== null) {
          // §5.2 权限引导：设提醒前确保通知权限，被拒引导去设置（不 schedule）。
          const granted = await alarmService.ensurePermission();
          if (!granted) {
            Alert.alert(
              '通知权限未开启',
              '备忘已保存，但提醒无法设置。请在系统设置中开启通知后重试。',
              [
                { text: '稍后', style: 'cancel' },
                { text: '去设置', onPress: () => Linking.openSettings() },
              ],
            );
            return; // 内容已存，提醒待用户开权限后重试（重存会再触发 execute）
          }
        }
        await scheduleReminderUseCase.execute(memo.id, remindAt);
      }
      savedRef.current = true;
      navigation.goBack();
    } catch (err) {
      handleSaveError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('删除备忘', '删除后不可恢复，确定删除？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          // delete 级联取消闹铃已由 memoUseCase 实现（注入 alarmService，delete 时 cancelByMemo，§验收8，金哥）。
          // screen 只调 memoUseCase.delete，不直接碰 alarm（D1 usecase 粒度）。
          if (memoId) {
            try {
              await memoUseCase.delete(memoId);
            } catch {
              Alert.alert('删除失败', '请稍后重试。');
              return;
            }
          }
          savedRef.current = true;
          navigation.goBack();
        },
      },
    ]);
  };

  if (!loaded) {
    return (
      <Screen style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Text variant="caption" color="textFaint">
          加载中...
        </Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ padding: theme.space.lg, paddingBottom: theme.space.xxxl }}
          keyboardShouldPersistTaps="handled"
        >
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="标题"
            style={{
              fontSize: theme.font.size.xxl,
              fontWeight: theme.font.weight.semibold,
              paddingVertical: theme.space.xs,
            }}
          />
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="写点什么..."
            multiline
            style={{
              minHeight: 120,
              textAlignVertical: 'top',
              paddingVertical: theme.space.sm,
              marginTop: theme.space.sm,
            }}
          />

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.xs, marginTop: theme.space.md }}>
            {tags.map((t) => (
              <Pressable key={t} onPress={() => removeTag(t)} hitSlop={TAG_HIT_SLOP}>
                <Chip label={`${t} ×`} />
              </Pressable>
            ))}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.xs, marginTop: theme.space.md }}>
            <MaterialIcons name="label" size={18} color={theme.colors.textFaint} />
            <TextInput
              value={tagDraft}
              onChangeText={setTagDraft}
              placeholder="添加标签（回车确认）"
              onSubmitEditing={addTag}
              style={{ flex: 1 }}
            />
          </View>

          {/* 提醒时间（v1.1 §3 / §5.2） */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.space.xs,
              marginTop: theme.space.md,
            }}
          >
            <MaterialIcons name="notifications" size={18} color={theme.colors.primary} />
            {remindAt !== null ? (
              <>
                <Pressable onPress={openPicker} hitSlop={TAG_HIT_SLOP} style={{ flex: 1 }}>
                  <Text variant="body" color="primary">
                    {formatReminderAbsolute(remindAt)}
                  </Text>
                </Pressable>
                <Pressable onPress={() => setRemindAt(null)} hitSlop={TAG_HIT_SLOP}>
                  <MaterialIcons name="close" size={18} color={theme.colors.textFaint} />
                </Pressable>
              </>
            ) : (
              <Pressable onPress={openPicker} hitSlop={TAG_HIT_SLOP} style={{ flex: 1 }}>
                <Text variant="body" color="textMuted">
                  添加提醒
                </Text>
              </Pressable>
            )}
          </View>

          {showPicker ? (
            <DateTimePicker
              value={draftDate}
              mode={pickerMode}
              display="default"
              onChange={onPickerChange}
              minimumDate={pickerMode === 'date' ? new Date() : undefined}
            />
          ) : null}

          <View style={{ flexDirection: 'row', gap: theme.space.md, marginTop: theme.space.xxl }}>
            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={({ pressed }) => ({
                backgroundColor: pressed ? theme.colors.primaryActive : theme.colors.primary,
                borderRadius: theme.radius.md,
                paddingHorizontal: theme.space.xl,
                paddingVertical: theme.space.md,
                opacity: saving ? 0.6 : 1,
              })}
            >
              <Text variant="body" weight="semibold" style={{ color: '#FFFFFF' }}>
                {saving ? '保存中...' : '保存'}
              </Text>
            </Pressable>
            {isEditing ? (
              <Pressable
                onPress={handleDelete}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? theme.colors.dangerSoft : 'transparent',
                  borderRadius: theme.radius.md,
                  paddingHorizontal: theme.space.xl,
                  paddingVertical: theme.space.md,
                  borderWidth: 1,
                  borderColor: theme.colors.danger,
                })}
              >
                <Text variant="body" color="danger">
                  删除
                </Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
