---
feature_ids: [cloudnote]
topics: [theme, design-tokens, ui, frontend]
doc_kind: design
created: 2026-07-14
status: v0.1-draft
author: 烁烁/glm-5.2
based_on: cloudnote-architecture-v1.1.md (§3 页面结构 / §7 目录 theme/tokens.ts+theme.ts)
---

# CloudNote 主题令牌 V0.1（设计定值）

> 状态：v0.1 草案，前端 P0 产出。脚手架起来后转录为 `src/theme/tokens.ts` + `theme.ts`。
> 原则：V1.0 只出 Light；**结构按"原始令牌 → 语义令牌"两层收口**，Dark 主题后期加一层语义映射即可，不动组件。
> 产品调性（头脑风暴 §前端视角）：**个人化、安静、打开即写**。不要 Material 全套动效，不要高饱和。纸感、留白、克制。

---

## 1. 色彩（原始令牌 raw）

Light 主题。暖灰纸感底 + 沉静靛蓝主色。

| Token | 值 | 用途 |
|-------|----|------|
| `color.bg` | `#F6F5F2` | 全局背景（暖纸感） |
| `color.surface` | `#FFFFFF` | 卡片/输入/弹层底 |
| `color.surfaceAlt` | `#EFEDE8` | 次级面板/搜索框底 |
| `color.textPrimary` | `#1C1C1E` | 主文本 |
| `color.textSecondary` | `#6E6E73` | 次文本（时间/摘要） |
| `color.textTertiary` | `#A1A1A6` | 占位/禁用 |
| `color.primary` | `#3B5BDB` | 主色（FAB/选中/链接） |
| `color.primaryActive` | `#2F49B8` | 按压态 |
| `color.primarySoft` | `#E8EDFC` | 选中 chip 底/高亮块 |
| `color.success` | `#2F9E44` | 成功/已保存 |
| `color.warning` | `#E8A33D` | 注意 |
| `color.danger` | `#E03131` | 删除/破坏性操作 |
| `color.dangerSoft` | `#FDECEC` | 删除确认块底 |
| `color.pinned` | `#E8A33D` | 置顶标记（与 warning 同族=「留意」） |
| `color.divider` | `#E5E3DE` | 分隔线 |
| `color.border` | `#DCDAD4` | 输入框/卡片描边 |

### 环境徽章色（SettingsScreen 环境标识，§3）

| 环境 | 色 | 语义 |
|------|----|------|
| dev | `#3B5BDB` | 进行中（靛） |
| staging | `#E8A33D` | 测试/注意（琥珀） |
| prod | `#2F9E44` | 上线/就绪（绿） |

> 三色与主功能色系一致，不引入第五种色相，避免 demo 阶段视觉杂乱。

---

## 2. 间距（4px 基数）

| Token | 值 | 典型用途 |
|-------|----|------|
| `space.0` | 0 | — |
| `space.1` | 4 | 图标与文字内间距 |
| `space.2` | 8 | chip 内边距 / 紧凑行距 |
| `space.3` | 12 | 列表行内边距 |
| `space.4` | 16 | 卡片内边距 / 屏幕水平 margin（基准） |
| `space.5` | 20 | — |
| `space.6` | 24 | 区块间距 |
| `space.8` | 32 | 大区块间距 |
| `space.10` | 40 | — |
| `space.12` | 48 | 空状态插图区 |
| `space.16` | 64 | 顶部留白 |

---

## 3. 圆角

| Token | 值 | 用途 |
|-------|----|------|
| `radius.sm` | 6 | chip / 小标签 |
| `radius.md` | 10 | 输入框 / 小卡片 |
| `radius.lg` | 14 | 备忘卡片 |
| `radius.xl` | 20 | FAB / 大弹层 |
| `radius.pill` | 999 | 环境 chip / 状态点 |

---

## 4. 字体

V1.0 用系统字体（轻量化，不引自定义字体）。

| Token | 值 |
|-------|----|
| `font.family` | `'System'`（iOS SF / Android Roboto，RN 默认） |
| `font.size.xs` | 12 |
| `font.size.sm` | 14 |
| `font.size.base` | 16 |
| `font.size.lg` | 18 |
| `font.size.xl` | 22 |
| `font.size.xxl` | 26 |
| `font.size.title` | 30 |
| `font.weight.regular` | `400` |
| `font.weight.medium` | `500` |
| `font.weight.semibold` | `600` |
| `font.weight.bold` | `700` |
| `font.lineHeight.tight` | 1.2 |
| `font.lineHeight.normal` | 1.45 |
| `font.lineHeight.relaxed` | 1.6 |

**MemoEditScreen 标题**（§3 前端：大字号无边框）→ `font.size.xxl`(26) + `semibold`。
**列表卡片标题** → `font.size.lg`(18) + `medium`。
**摘要/时间** → `font.size.sm`(14) + `textSecondary`。

---

## 5. 阴影

| Token | 值（RN shadow + Android elevation） |
|-------|----|
| `shadow.card` | `{ shadowColor:'#000', shadowOffset:{w:0,h:1}, shadowOpacity:0.05, shadowRadius:3, elevation:2 }` |
| `shadow.floating` | `{ shadowColor:'#000', shadowOffset:{w:0,h:4}, shadowOpacity:0.14, shadowRadius:8, elevation:5 }` |

- 卡片用 `card`（极淡，纸感不浮夸）。
- FAB / Dialog 用 `floating`。

---

## 6. 语义令牌层（theme.ts）

组件/页面**只引用语义令牌**，不直接吃 raw hex。这样 Dark 主题只需重写语义映射。

```ts
// theme.ts —— 语义层（组件唯一入口）
export const theme = {
  colors: {
    background:   color.bg,           // 页面底
    surface:      color.surface,      // 卡片底
    surfaceAlt:   color.surfaceAlt,
    text:         color.textPrimary,
    textMuted:    color.textSecondary,
    textFaint:    color.textTertiary,
    primary:      color.primary,
    primaryActive:color.primaryActive,
    primarySoft:  color.primarySoft,
    success:      color.success,
    warning:      color.warning,
    danger:       color.danger,
    dangerSoft:   color.dangerSoft,
    pinned:       color.pinned,
    divider:      color.divider,
    border:       color.border,
  },
  space, radius, font, shadow,
};
```

---

## 7. V1.0 边界（诚实标注）

- **只做 Light**（v1.1 §3：V1.0 不做主题切换）。结构预留 Dark，不在 V1.0 实现。
- **不引自定义字体**（包体积 + demo 阶段不值得）。
- **不引图标库全家桶**：仅 `@expo/vector-icons`（Expo 内置，零增量，v1.1 §9 已补）。
- 相对时间（"3分钟前"）V1.0 用绝对时间兜底，省 i18n（头脑风暴 §前端不确定项）。
- 色值后续随 demo 视觉迭代微调，本文件升 v0.2。

---

_烁烁/glm-5.2🐾 · 2026-07-14 · 前端 P0_
