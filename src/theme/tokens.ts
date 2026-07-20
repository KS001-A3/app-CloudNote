/**
 * 设计令牌（原始层）。来源：docs/design/theme-tokens-v0.1.md。
 * 组件不直接引用此文件，统一走 theme.ts 语义层（便于后续加 Dark 主题，只改映射不改组件）。
 * 产品调性：个人化、安静、打开即写——暖灰纸感底 + 沉静靛蓝主色，低饱和。
 */

export const color = {
  bg: '#F6F5F2',
  surface: '#FFFFFF',
  surfaceAlt: '#EFEDE8',
  textPrimary: '#1C1C1E',
  textSecondary: '#6E6E73',
  textTertiary: '#A1A1A6',
  primary: '#3B5BDB',
  primaryActive: '#2F49B8',
  primarySoft: '#E8EDFC',
  success: '#2F9E44',
  warning: '#E8A33D',
  danger: '#E03131',
  dangerSoft: '#FDECEC',
  pinned: '#E8A33D',
  divider: '#E5E3DE',
  border: '#DCDAD4',
} as const;

/** 环境徽章色（SettingsScreen 环境标识，v1.1 §3）。与主色系同源，不引第五色相。 */
export const envColor = {
  development: '#3B5BDB',
  staging: '#E8A33D',
  production: '#2F9E44',
} as const;

/** 间距（4px 基数）。 */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  pill: 999,
} as const;

/** V1.0 用系统字体（轻量化，不引自定义字体）。 */
export const font = {
  family: 'System',
  size: { xs: 12, sm: 14, base: 16, lg: 18, xl: 22, xxl: 26, title: 30 },
  weight: { regular: '400', medium: '500', semibold: '600', bold: '700' },
  lineHeight: { tight: 1.2, normal: 1.45, relaxed: 1.6 },
} as const;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  floating: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 5,
  },
} as const;
