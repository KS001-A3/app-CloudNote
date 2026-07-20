/**
 * Text —— 主题化文本薄封装。variant 决定字号/行高/字重，color 走语义令牌。
 */

import { Text as RNText, type TextProps } from 'react-native';
import { theme } from '@/theme/theme';

type Variant = 'title' | 'subtitle' | 'body' | 'caption' | 'hint';
type Weight = 'regular' | 'medium' | 'semibold' | 'bold';
type ColorKey =
  | 'text'
  | 'textMuted'
  | 'textFaint'
  | 'primary'
  | 'danger'
  | 'success'
  | 'warning'
  | 'pinned';

interface Props extends TextProps {
  variant?: Variant;
  color?: ColorKey;
  weight?: Weight;
}

const VARIANT = {
  title: { fontSize: theme.font.size.xxl, lineHeight: theme.font.lineHeight.tight, fontWeight: theme.font.weight.semibold },
  subtitle: { fontSize: theme.font.size.lg, lineHeight: theme.font.lineHeight.normal, fontWeight: theme.font.weight.medium },
  body: { fontSize: theme.font.size.base, lineHeight: theme.font.lineHeight.relaxed, fontWeight: theme.font.weight.regular },
  caption: { fontSize: theme.font.size.sm, lineHeight: theme.font.lineHeight.normal, fontWeight: theme.font.weight.regular },
  hint: { fontSize: theme.font.size.xs, lineHeight: theme.font.lineHeight.normal, fontWeight: theme.font.weight.regular },
} as const;

const WEIGHT = {
  regular: theme.font.weight.regular,
  medium: theme.font.weight.medium,
  semibold: theme.font.weight.semibold,
  bold: theme.font.weight.bold,
} as const;

export function Text({ variant = 'body', color = 'text', weight, style, ...rest }: Props) {
  const v = VARIANT[variant];
  return (
    <RNText
      style={[
        {
          fontFamily: theme.font.family,
          fontSize: v.fontSize,
          lineHeight: Math.round(v.fontSize * v.lineHeight),
          fontWeight: weight ? WEIGHT[weight] : v.fontWeight,
          color: theme.colors[color],
        },
        style,
      ]}
      {...rest}
    />
  );
}
