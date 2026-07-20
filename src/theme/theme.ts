/**
 * 语义令牌层（组件唯一入口）。原始令牌 → 语义映射。
 * 组件/页面只引用 theme，不直接吃 raw hex。Dark 主题后期只改此映射，组件不动。
 */

import { color, envColor, space, radius, font, shadow } from './tokens';

export const theme = {
  colors: {
    background: color.bg,
    surface: color.surface,
    surfaceAlt: color.surfaceAlt,
    text: color.textPrimary,
    textMuted: color.textSecondary,
    textFaint: color.textTertiary,
    primary: color.primary,
    primaryActive: color.primaryActive,
    primarySoft: color.primarySoft,
    success: color.success,
    warning: color.warning,
    danger: color.danger,
    dangerSoft: color.dangerSoft,
    pinned: color.pinned,
    divider: color.divider,
    border: color.border,
  },
  envColor,
  space,
  radius,
  font,
  shadow,
} as const;

export type Theme = typeof theme;
