/**
 * TextInput —— 主题化输入框薄封装。placeholder 走 textFaint。
 * 不强加布局（无 flex/width）——宽度由调用方控制（搜索框 flex:1，编辑页靠父容器 stretch）。
 * style 与调用方合并（调用方覆盖），修复此前 {...props} 整体覆盖 base style 的 bug。
 */

import { TextInput as RNTextInput, type TextInputProps } from 'react-native';
import { theme } from '@/theme/theme';

export function TextInput({ style, ...rest }: TextInputProps) {
  return (
    <RNTextInput
      placeholderTextColor={theme.colors.textFaint}
      style={[
        {
          fontFamily: theme.font.family,
          fontSize: theme.font.size.base,
          color: theme.colors.text,
          paddingVertical: theme.space.sm,
        },
        style,
      ]}
      {...rest}
    />
  );
}
