---
feature_ids: [cloudnote]
topics: [architecture, mobile, expo, react-native, env-separation, v1-final]
doc_kind: design
created: 2026-07-14
status: v1.1-final-pending-approval
author: 宪宪/glm-5.2（主持综合）
based_on: 三视角头脑风暴（brainstorm-perspectives.md + cloudnote-v1-brainstorm-notes.md）
supersedes: cloudnote-architecture-v1.0.md
---

# CloudNote 架构设计 V1.1（定稿）

> 状态：**定稿，待 co-creator 批准**。批准后即开工。
> 来源：基于三视角头脑风暴综合（前端/数据/测试独立分析 → 共识 + 分歧收敛）。非个人拍板。
> 主持：宪宪/glm-5.2。共识来源标注于各节。

---

## 1. V1.0 范围

### ✅ In Scope

| # | 功能 | 说明 |
|---|------|------|
| 1 | 备忘录 CRUD | 新建/查看/编辑/删除，本地持久化 |
| 2 | 备忘列表 | 排序（更新时间/置顶）、搜索、标签筛选、空状态 |
| 3 | 闹铃提醒 | 定时提醒 + HIGH channel + 点击进备忘 + 权限引导 |
| 4 | 基本 UI 样式 | 列表/编辑/设置三页，可看的 demo，左滑删除 |
| 5 | 三环境 build profile | dev/staging/prod 骨架 |
| 6 | 分层架构 + DI | 切换友好骨架，集成留接口 |
| 7 | 测试基建 | domain 单测 + 契约测试 + ESLint 依赖方向 |

### ⏸️ Out of Scope（留口子，demo 后演进）

| 功能 | V1.0 处理 | 演进 |
|------|----------|------|
| 云同步 | 不做，保留 Repository 接口抽象 | demo 后评估 |
| 天气 | 留 WeatherService 接口（无状态）+ Memo.weather 字段 | 低优先级，可手动 |
| 日历 | 留 CalendarService 接口骨架（标注未实现） | demo 后 |
| 闹铃高级 UX | 基础提醒 only（不做贪睡/重复/全屏唤醒）；留 `repeatRule` 字段 | 砚砚/烁烁 input 后迭代 |
| iOS | 架构不排斥，V1.0 只出 Android APK | 后续 |

---

## 2. 设计原则

1. **轻量化**：依赖最小、本地优先、无强制后端。
2. **环境分离**：dev/staging/prod 三套隔离，可共存于同一手机。
3. **切换友好**：分层解耦，UI 与业务/数据/集成分离。
4. **可降级**：弱依赖功能留接口 + feature flag。
5. **三条底线**（数据视角强调）：domain 零 Expo 依赖 · lint 强制依赖方向 · 集成层不碰持久化。

---

## 3. 页面与导航结构

导航：React Navigation（native-stack，TypedNavigator 类型安全路由）。

```
App
 └─ StackNavigator
     ├─ MemoListScreen     主页：列表 + 搜索 + 新建入口
     ├─ MemoEditScreen     编辑/新建：标题/内容/标签/提醒
     └─ SettingsScreen     设置：环境/权限/关于
```

**MemoListScreen**（前端视角补充）：搜索框（可折叠）+ 设置入口；列表分「置顶/最近」两段，卡片式（标题/摘要两行/时间/标签 chips/提醒标记）；**空状态引导文案**（demo「能看」关键）；右下 FAB；**左滑删除替代长按多选**（gesture-handler Swipeable，更直觉更轻）。

**MemoEditScreen**（前端）：标题输入（大字号无边框）→ 内容（多行自适应）→ 标签（chip 式回车添加）→ 提醒时间（DateTimePicker）；**手动保存 + 返回未保存提示**（自动保存 demo 阶段复杂度不值得）；删除确认 Dialog。

**SettingsScreen**（前端）：环境标签（颜色 chip 区分 dev/staging/prod）+ 通知权限状态跳转（`Linking.openSettings()`）+ 版本号。V1.0 不做主题切换。

---

## 4. 数据模型与存储

### 4.1 Memo 模型

```ts
interface Memo {
  id: string;                 // UUID v4
  title: string;
  content: string;
  createdAt: number;          // epoch ms
  updatedAt: number;
  pinned: boolean;
  tags: string[];
  remindAt: number | null;        // 闹铃时间，null=无提醒
  repeatRule: string | null;      // RFC5545 RRULE，V1.0 始终 null（留重复提醒口子）【D4 主持采纳】
  weather: Weather | null;        // V1.0 始终 null，留字段
  calendarEventId: string | null;// V1.0 始终 null，留字段
}
interface Weather {
  temp?: number;
  condition?: string;
  source: 'api' | 'manual';
  fetchedAt?: number;
}
```

### 4.2 SQLite Schema（数据视角确认）

```sql
CREATE TABLE IF NOT EXISTS memos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  pinned INTEGER NOT NULL DEFAULT 0,
  remind_at INTEGER,
  repeat_rule TEXT,               -- V1.0 始终 NULL，留字段
  tags TEXT NOT NULL DEFAULT '[]',
  weather TEXT,
  calendar_event_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_updated ON memos(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_remind ON memos(remind_at);
```

- 硬删除，**不加软删除字段**（V1.0 无云同步，软删除只增查询复杂度）。
- tags 存 JSON，V1.0 用 LIKE 查询；>500 条评估切 `json_each` 或独立关系表（不过度设计）。

### 4.3 Repository 接口（留云同步口子，不留同步语义）

```ts
interface MemoRepository {
  getAll(opts?: { search?: string; tag?: string }): Promise<Memo[]>;
  getById(id: string): Promise<Memo | null>;
  save(memo: Memo): Promise<void>;
  delete(id: string): Promise<void>;
  getByRemindRange(from: number, to: number): Promise<Memo[]>;
}
```

> 接口分层保留（未来加 RemoteMemoRepository 接口不动），**不塞 sync()/pullSince() 等同步方法**（YAGNI，没定后端协议前设计是空想）。

---

## 5. 闹铃集成（V1.0 唯一实现的集成）

### 5.1 接口（数据视角修正）

```ts
interface AlarmService {
  schedule(memoId: string, time: number): Promise<string>;
  cancelByMemo(memoId: string): Promise<void>;     // 主用，内部查 ScheduledNotifications 取消
  requestPermission(): Promise<boolean>;
  ensurePermission(): Promise<boolean>;             // 首次进编辑页检查
  getPendingResponse(): Promise<{ memoId: string } | null>;  // 冷启动取待处理通知
  onNotificationTap(cb: (memoId: string) => void): () => void; // 运行时监听，返回 unsubscribe
}
```

**修正点**（数据视角）：
- `cancelByMemo` 为主，不暴露 `cancel(notificationId)`——notificationId 是实现细节，不上浮 domain（Memo 不存它）。
- **联动编排**（改 remindAt → 先 cancelByMemo → 再 schedule）在 `ScheduleReminderUseCase`，不在 AlarmService。AlarmService 只做原子操作。
- `requestPermission`/`ensurePermission` 在 APP 启动或首次设提醒时调，不等 schedule。

### 5.2 实现：expo-notifications

- 独立 channel `memo-reminders`，重要级 `HIGH`（锁屏横幅 + 弹出）。
- 通知标题=备忘标题，正文=内容前两行摘要，data={ memoId }。
- 通知点击：`onNotificationTap` 回调 → 导航到 MemoEditScreen；冷启动用 `getPendingResponse` 在导航 mount 前判断。
- **权限引导 UX**（前端）：被拒时编辑页提示「通知权限未开启，点此去开启」→ `Linking.openSettings()`。

### 5.3 边界（诚实标注）

expo-notifications 本地通知能做定时提醒，但精确闹钟/强后台保活弱于原生 AlarmManager。V1.0 备忘提醒够用。

### 5.4 切原生触发条件（测试视角量化）

任一触发即进入迁移评估（**不必整体切原生，可只把 AlarmService 换原生 module**）：
- **准时性**：Doze+熄屏下 `|T'-T|>60s` 占比 >20%（样本≥20）。
- **漏触发率**：>5%（样本≥20）。
- **重启后丢失**：任一已 schedule 未到点提醒重启后失效。
- **性能**（非闹铃）：500 条下列表首屏 >1.5s 或搜索 >500ms。

---

## 6. 集成层接口（数据视角修正）

### 6.1 统一错误处理

失败抛 **typed 异常**（`AlarmPermissionDeniedError` / `AlarmScheduleFailedError`），usecase catch 后转领域错误给 UI。不用返回值表示错误（null/false 丢失原因）。

### 6.2 WeatherService（修正：无状态数据源，不碰持久化）

```ts
interface WeatherService {
  getWeather(opts?: { date?: number; location?: string }): Promise<Weather | null>;
  promptManualInput(): Promise<Weather | null>;  // 弹出手动填写，返回 Weather 对象
}
// 持久化归 Repository.save（手动填 → WeatherService 返回 → 存 Memo.weather → save）
// V1.0 仅接口骨架，不实现
```

### 6.3 CalendarService（骨架）

```ts
interface CalendarService {
  exportToCalendar(memo: Memo): Promise<string>;  // 单向导出，返回 eventId
  cancelEvent(eventId: string): Promise<void>;
  // V1.0: NOT IMPLEMENTED. Interface only. 单向导出后备忘与日历事件脱钩，备忘改不同步日历。
}
```

---

## 7. 分层架构与目录结构

```
src/
├── app/
│   ├── App.tsx
│   ├── navigation.tsx          # 栈导航（TypedNavigator）
│   └── di.ts                   # 工厂函数装配（穷人版 DI，不引框架）
├── screens/                    # 页面（烁烁）
├── components/
│   ├── base/                   # 薄封装基础组件（Button/Card/Chip/Dialog/EmptyState...）
│   └── (业务组件 MemoItem/SearchBar/TagInput/ReminderPicker/EnvironmentBadge)
├── theme/                      # tokens.ts + theme.ts（设计令牌收口）【前端补充】
├── store/                      # zustand store（UI 视图状态）【前端补充，v1.0 缺失】
├── domain/                     # 框架无关纯 TS（零 Expo 依赖）
│   ├── models.ts
│   ├── ports.ts                # Repository/Service 接口
│   ├── usecases/
│   └── errors.ts               # typed 异常
├── data/
│   ├── sqlite/                 # db.ts + ExpoMemoRepository
│   └── mock/                   # MockMemoRepository/MockAlarmService（前端并行开发用）
├── integrations/
│   ├── alarm/ExpoAlarmService.ts
│   ├── calendar/CalendarService.ts   # 骨架
│   └── weather/WeatherService.ts     # 骨架
├── config/                     # getConfig() 按环境返回配置
└── utils/
```

**依赖规则**（单向）：UI(screens/components/store) → domain(usecases/ports) ← data/integrations(实现)。实现通过 DI 注入，UI 不直接 import 实现类。**ESLint `no-restricted-imports` 强制**（脚手架阶段配）。

---

## 8. 环境分离配置

### 8.1 eas.json（三 build profile）

```jsonc
{
  "build": {
    "development": { "developmentClient": true, "distribution": "internal", "env": { "APP_ENV": "development" }, "applicationIdSuffix": ".dev" },
    "staging": { "distribution": "internal", "env": { "APP_ENV": "staging" }, "applicationIdSuffix": ".staging" },
    "production": { "env": { "APP_ENV": "production" } }
  }
}
```

### 8.2 AppConfig（数据视角补充 apiBaseUrl）

```ts
interface AppConfig {
  env: 'development' | 'staging' | 'production';
  appName: string;
  apiBaseUrl: string | null;      // 预留配置位，V1.0=null【数据视角补充】
  enableWeatherApi: boolean;      // V1.0=false
  enableCalendar: boolean;        // V1.0=false
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}
```

`.env.{env}` 写 `API_BASE_URL=`（空值占位）。包名：`com.cloudnote`（prod）/ `.dev` / `.staging`。

---

## 9. 依赖清单（轻量化）

| 包 | 用途 | 来源 |
|----|------|------|
| expo / react-native | 框架 | — |
| expo-sqlite | 本地存储 | 数据 |
| expo-notifications | 闹铃 | — |
| @react-navigation/native + native-stack | 导航（TypedNavigator） | 前端 |
| react-native-screens, react-native-safe-area-context | 导航依赖 | — |
| react-native-gesture-handler | 左滑删除 Swipeable | 前端 |
| @react-native-community/datetimepicker | 提醒时间选择 | **前端补充（v1.0 遗漏）** |
| @expo/vector-icons | 图标 | **前端补充** |
| zustand | 轻量状态管理 | — |
| uuid | memo id（v4） | 数据 |
| jest + jest-expo | 单测 | 测试 |
| typescript, eslint | 类型/lint | — |

不引入：重型 UI 库、Redux、inversify/tsyringe、axios（用 fetch）。

---

## 10. 任务分工

| 猫 | V1.0 产出 |
|----|----------|
| **宪宪**（设计） | 本定稿 + 脚手架结构规范 + 过程 review（不写代码） |
| **金哥**（数据/集成） | domain(models/ports/errors/usecases) + data/sqlite + integrations/alarm + di.ts + config + ESLint 规则 |
| **烁烁**（前端） | screens + components(base+业务) + theme + store + navigation + 权限引导/空状态/左滑/返回拦截 |
| **砚砚**（测试） | domain 单测 + 契约测试 + 三环境 checklist + 闹铃真机测试方案 + 扩展验收清单 |

**并行**：烁烁用 `data/mock/` 的 MockRepository/MockAlarmService 开发 UI，金哥同步实现 ports，DI 装配对接。

---

## 11. 待对齐项（D1/D2/D3 — 主持默认建议，金哥+烁烁实现时可协商）

| # | 议题 | 主持默认建议 | 协商方 |
|---|------|------------|--------|
| D1 | usecase 粒度 | 折中：按聚合组织（`memoUseCase` 暴露 CRUD），但 `ScheduleReminder`（改 remindAt+调 AlarmService+save 三步事务）单独抽出 | 金哥+烁烁 |
| D2 | store 刷新机制 | usecase 返回结果，screen 调用后显式刷新 store（不引入事件总线，YAGNI） | 金哥+烁烁 |
| D3 | 通知冷启动回调 | `getPendingResponse()`（冷启动取待处理）+ `onNotificationTap(cb)`（运行时监听）两个都提供 | 金哥+烁烁 |

---

## 12. demo 验收标准（测试视角扩展，11 条）

1. 备忘 CRUD + 重启不丢数据
2. 列表排序/置顶/搜索/标签筛选
3. 闹铃：设提醒→后台→到点通知→点击进备忘
4. 三环境 build（dev Expo Go / staging+prod 出 APK）
5. 三页面 UI 完整可看、无错位
6. 架构分层清晰（ESLint 依赖方向通过）
7. **数据完整性边界**（超长/空备忘/emoji/SQL 注入串）
8. **闹铃联动**（删有提醒备忘→通知取消；改 remindAt→旧取消新建立；过去时间行为）
9. **三环境共存**（三 APK 同装一机数据互不污染）
10. **权限降级**（通知被拒时设提醒 UX 兜底）
11. **可重复构建**（同 commit 干净环境 eas build 两次一致）

---

## 13. 测试策略（测试视角）

- **domain 单测**（主力）：Jest + jest-expo，usecases 行覆盖 ≥90%，注入 mock Repository/AlarmService，正常+异常路径。
- **契约测试**：MemoRepository 接口一组用例，fake + 真实实现各跑一遍，保证一致。
- **ESLint**：`no-restricted-imports` 强制 UI 不 import data/integrations（自动化依赖方向检查）。
- **闹铃真机测试**：准时性/漏触发/重启后三维度，跨≥2 厂商（含一台激进杀后台如小米/华为），连续 3 天每天 10 条。
- **三环境验证**：build 层（出包/包名/图标/config）+ 运行时层（共存/标识/feature flag/日志级别）。

---

## 14. 后续演进路径（demo 后）

1. 据 demo 体验迭代 UI/闹铃 UX（烁烁+砚砚 input）。
2. 日历集成实现（接口已有）。
3. 天气集成（手动填写优先，API 可选）。
4. 评估云同步 → 决定是否引入后端（金哥上）。
5. 闹铃后台能力不足 → 按 §5.4 量化标准评估切 AlarmService 原生 module。

---

## 15. 环境与工具（开工前）

- Node.js v24.18.0 ✅ / npm 11.16.0 ✅ / git 2.55.0 ✅（均 D 盘）
- Expo Go ✅（co-creator 已装）
- 待出：Expo Go 使用教程（宪宪，脚手架起来后）

---

_定稿：宪宪/glm-5.2🐾 · 2026-07-14 · 基于三视角头脑风暴综合 · 待 co-creator 批准_
