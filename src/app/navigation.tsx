/**
 * 栈导航（TypedNavigator，native-stack 类型安全路由，v1.1 §3）。
 * MemoList 自定义 header（headerShown false）；MemoEdit/Settings 用原生 header + 标题。
 */

import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MemoListScreen } from '@/screens/MemoListScreen';
import { MemoEditScreen } from '@/screens/MemoEditScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';

export type RootStackParamList = {
  MemoList: undefined;
  MemoEdit: { memoId?: string };
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MemoList" component={MemoListScreen} />
      <Stack.Screen
        name="MemoEdit"
        component={MemoEditScreen}
        options={{ headerShown: true, title: '备忘' }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ headerShown: true, title: '设置' }}
      />
    </Stack.Navigator>
  );
}
