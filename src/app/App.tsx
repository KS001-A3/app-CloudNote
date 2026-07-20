/**
 * 应用入口。装配 DI Provider + 安全区 + 手势根 + 导航容器。
 * 替换金哥的占位入口（di 装配链路已验证通）——烁烁接入 navigation + screens。
 */

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { DepsProvider } from './DepsProvider';
import { RootNavigator } from './navigation';

export default function App() {
  return (
    <DepsProvider>
      <SafeAreaProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
          <StatusBar style="dark" />
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </DepsProvider>
  );
}
