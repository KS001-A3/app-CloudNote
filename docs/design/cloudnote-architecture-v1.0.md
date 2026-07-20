---
feature_ids: [cloudnote]
topics: [architecture, mobile, expo, react-native, env-separation, v1-final]
doc_kind: design
created: 2026-07-14
status: personal-draft-brainstorm-input
author: 宪宪/glm-5.2
supersedes: cloudnote-architecture-v0.1.md
---

# CloudNote 架构设计 V1.0（定稿）

> 状态：**定稿，待 co-creator 批准**。批准后即开工。
> 主持：宪宪/glm-5.2。基于 v0.1 讨论稿 + co-creator 方向收敛。
> 方向（co-creator）：先出 V1.0，实现本地功能，做样式，出 demo，再据 demo 演进。

---

## 1. V1.0 范围

### ✅ In Scope（V1.0 做）

| # | 功能 | 说明 |
|---|------|------|
| 1 | 备忘录 CRUD | 新建/查看/编辑/删除，本地持久化 |
| 2 | 备忘列表 | 排序（更新时间/置顶）、搜索、标签筛选 |
| 3 | 闹铃提醒 | 给备忘设定时提醒，到点推送通知，点击进备忘 |
| 4 | 基本 UI 样式 | 列表页 + 编辑页 + 设置页，可看的 demo |
| 5 | 三环境 build profile | dev/staging/prod 骨架（为后续准备） |
| 6 | 分层架构 + DI | 切换友好的骨架，集成留接口 |

### ⏸️ Out of Scope（V1.0 不做，留口子）

| 功能 | V1.0 处理 | 演进时机 |
|------|----------|---------|
| 云同步 | 不做 | demo 后评估 |
| 天气 | 数据模型留 `weather` 字段，不实现 | 低优先级，可手动填写 |
| 日历集成 | 留 `CalendarService` 接口骨架，不实现 | demo 后 |
| 闹铃高级 UX | 只做基础定时提醒 | 砚砚/烁烁 input 后迭代 |
| iOS | 架构不排斥，V1.0 只出 Android APK | 后续 |

---

## 2. 设计原则（沿用 v0.1）

1. **轻量化**：依赖最小、本地优先、无强制后端。
2. **环境分离**：dev/staging/prod 三套隔离，可共存于同一手机。
3. **切换友好**：分层解耦，UI 与业务/数据/集成分离。
4. **可降级**：弱依赖功能留接口 + feature flag。

---

## 3. 页面与导航结构

导航：React Navigation（栈导航）。

```
App
 └─ StackNavigator
     ├─ MemoListScreen     （主页）备忘列表 + 搜索 + 新建入口
     ├─ MemoEditScreen     编辑/新建备忘（标题/内容/标签/提醒时间）
     └─ SettingsScreen     设置（环境信息、通知权限、关于）
```

- **MemoListScreen**：列表项（标题/摘要/时间/置顶标记/提醒标记），顶部搜索框，浮动「+」新建按钮，长按多选删除。
- **MemoEditScreen**：标题输入、内容输入、标签、提醒时间选择器（接闹铃）、保存/删除。
- **SettingsScreen**：显示当前环境（dev/staging/prod）、通知权限状态+跳转开启、版本号。

---

## 4. 数据模型与存储

### 4.1 Memo 模型（TypeScript）

```ts
interface Memo {
  id: string;            // UUID
  title: string;
  content: string;
  createdAt: number;     // epoch ms
  updatedAt: number;
  pinned: boolean;
  tags: string[];
  remindAt: number | null;   // 闹铃时间，null=无提醒
  weather: Weather | null;   // V1.0 始终 null，留字段
  calendarEventId: string | null; // V1.0 始终 null，留字段
}
interface Weather {
  temp?: number;
  condition?: string;
  source: 'api' | 'manual';
  fetchedAt?: number;
}
```

### 4.2 SQLite Schema

存储用 `expo-sqlite`。

```sql
CREATE TABLE IF NOT EXISTS memos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  pinned INTEGER NOT NULL DEFAULT 0,
  remind_at INTEGER,
  tags TEXT NOT NULL DEFAULT '[]',     -- JSON array
  weather TEXT,                         -- JSON, nullable
  calendar_event_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_updated ON memos(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_remind ON memos(remind_at);
```

### 4.3 Repository 接口

```ts
interface MemoRepository {
  getAll(opts?: { search?: string; tag?: string }): Promise<Memo[]>;
  getById(id: string): Promise<Memo | null>;
  save(memo: Memo): Promise<void>;       // insert or update
  delete(id: string): Promise<void>;
  getByRemindRange(from: number, to: number): Promise<Memo[]>; // 闹铃查询
}
```

---

## 5. 闹铃集成（V1.0 唯一实现的集成）

### 5.1 接口

```ts
interface AlarmService {
  schedule(memoId: string, time: number): Promise<string>; // 返回 notificationId
  cancel(notificationId: string): Promise<void>;
  cancelByMemo(memoId: string): Promise<void>;
  requestPermission(): Promise<boolean>;
}
```

### 5.2 实现：expo-notifications

- `Notifications.requestPermissionsAsync()` 申请通知权限。
- `Notifications.scheduleNotificationAsync({ content, trigger })` 定时触发。
- trigger 用 `DateTrigger`（指定 remindAt 时间）。
- content：标题=备忘标题，正文=内容摘要，data={ memoId }。
- **通知点击**：`Notifications.addNotificationResponseReceivedListener` → 解析 memoId → 导航到 MemoEditScreen。
- **联动**：备忘保存时，若 remindAt 变化 → 取消旧通知 + 建新通知；备忘删除 → 取消通知。

### 5.3 边界（诚实标注）

`expo-notifications` 本地通知能做定时提醒，但：
- 精确闹钟（需 Doze 模式下仍准时）弱于原生 `AlarmManager`。
- 强后台保活能力有限。
- V1.0 备忘提醒场景够用；若 demo 后发现提醒不准时，作为切原生的触发条件之一。

---

## 6. 分层架构与目录结构

```
cloudnote/
├── .cat-cafe/ .claude/ docs/        # 协作配置（保留）
├── src/
│   ├── app/
│   │   ├── App.tsx                  # 根组件
│   │   ├── navigation.tsx           # 栈导航定义
│   │   └── di.ts                    # DI 容器装配（注入 Repository/Service 实现）
│   ├── screens/                     # 页面（烁烁）
│   │   ├── MemoListScreen.tsx
│   │   ├── MemoEditScreen.tsx
│   │   └── SettingsScreen.tsx
│   ├── components/                  # 可复用组件（烁烁）
│   │   ├── MemoItem.tsx
│   │   ├── SearchBar.tsx
│   │   └── TagInput.tsx
│   ├── domain/                      # 框架无关纯 TS（金哥）
│   │   ├── models.ts                # Memo/Weather 类型
│   │   ├── ports.ts                 # Repository/Service 接口定义
│   │   └── usecases/                # 业务用例（createMemo/scheduleReminder...）
│   ├── data/                        # 数据层实现（金哥）
│   │   ├── sqlite/
│   │   │   ├── db.ts                # DB 初始化 + migration
│   │   │   └── ExpoMemoRepository.ts
│   ├── integrations/                # 集成层（金哥）
│   │   ├── alarm/
│   │   │   └── ExpoAlarmService.ts
│   │   ├── calendar/
│   │   │   └── CalendarService.ts   # V1.0 仅接口骨架
│   │   └── weather/
│   │       └── WeatherService.ts    # V1.0 仅接口骨架
│   ├── config/
│   │   └── index.ts                 # getConfig() 按环境返回配置
│   └── utils/
├── assets/                          # 图标/字体
├── app.config.js                    # Expo 动态配置（按 profile）
├── eas.json                         # 构建 profile（dev/staging/prod）
├── .env.development
├── .env.staging
├── .env.production
├── .gitattributes                   # 换行符显式管理
├── .gitignore
├── tsconfig.json
└── package.json
```

**依赖规则**：UI(screens/components) → domain(usecases/ports) ← data/integrations(实现)。实现通过 DI 注入，UI 不直接 import 实现类。

---

## 7. 环境分离配置

### 7.1 eas.json（三 build profile）

```jsonc
{
  "cli": { "version": ">= 5.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "env": { "APP_ENV": "development" },
      "applicationIdSuffix": ".dev"
    },
    "staging": {
      "distribution": "internal",
      "env": { "APP_ENV": "staging" },
      "applicationIdSuffix": ".staging"
    },
    "production": {
      "env": { "APP_ENV": "production" }
    }
  }
}
```

### 7.2 app.config.js（动态注入）

按 `APP_ENV` / `EAS_BUILD_PROFILE` 设置：
- 包名：`com.cloudnote`（prod）/ `com.cloudnote.dev` / `com.cloudnote.staging`
- APP 名称：`CloudNote` / `CloudNote Dev` / `CloudNote Staging`
- 图标可区分（dev/staging 加角标）

### 7.3 代码侧 config

`src/config/index.ts` 的 `getConfig()` 返回：
```ts
interface AppConfig {
  env: 'development' | 'staging' | 'production';
  appName: string;
  enableWeatherApi: boolean;  // feature flag，V1.0=false
  enableCalendar: boolean;    // V1.0=false
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}
```

---

## 8. 依赖清单（轻量化）

| 包 | 用途 | 必需 |
|----|------|------|
| expo / react-native | 框架 | ✅ |
| expo-sqlite | 本地存储 | ✅ |
| expo-notifications | 闹铃提醒 | ✅ |
| @react-navigation/native + native-stack | 导航 | ✅ |
| react-native-screens, react-native-safe-area-context | 导航依赖 | ✅ |
| zustand | 轻量状态管理 | ✅ |
| uuid | 生成 memo id | ✅ |
| typescript, eslint, @types/* | 类型/lint | ✅ |

不引入：重型 UI 库（NativeBase/paper）、Redux、axios（用 fetch）。

---

## 9. 任务分工

> co-creator 分工：宪宪设计不写代码，烁烁前端，金哥后端，砚砚测试。
> V1.0 纯本地，「后端」= 数据层 + 集成层。

| 猫 | 负责 | V1.0 产出 |
|----|------|----------|
| **宪宪**（设计） | 架构定稿、接口契约、review | 本文档 + 脚手架结构规范 + 过程 review |
| **金哥**（数据/集成） | domain + data + integrations | Memo 模型、SQLite Repository、AlarmService、DI 装配、config |
| **烁烁**（前端） | UI 层 | 三个页面 + 组件 + 导航 + 样式 |
| **砚砚**（测试） | 测试方案 | domain 单测、闹铃集成测试、三环境验证、demo 验收 |

**协作接口**：烁烁的 UI 只依赖 `domain/ports.ts` 的接口和 usecases；金哥实现 ports 并在 `di.ts` 装配。两者可并行——烁烁先按接口 mock 开发 UI，金哥同步实现。

---

## 10. V1.0 Demo 验收标准

demo 完成 = 以下全部通过（砚砚验收）：

1. **备忘 CRUD**：能新建/编辑/删除/查看备忘，重启 APP 数据不丢。
2. **列表**：按更新时间排序，置顶生效，搜索能筛标题/内容，标签筛选有效。
3. **闹铃**：设提醒 → 后台 → 到点收到通知 → 点击通知打开对应备忘。
4. **三环境**：dev 包能 Expo Go 跑；staging/prod 能 EAS Build 出 APK（prod 包名无后缀）。
5. **样式**：三个页面 UI 完整、可看、无明显错位。
6. **架构**：分层清晰，UI 不直接 import 实现（砚砚 review 依赖方向）。

---

## 11. 后续演进路径（demo 后）

1. 据 demo 体验迭代 UI/闹铃 UX（烁烁+砚砚 input）。
2. 日历集成实现（CalendarService 接口已有）。
3. 天气集成（手动填写优先，API 可选）。
4. 评估云同步需求 → 决定是否引入后端（届时金哥上）。
5. 若闹铃后台能力不足 → 评估切原生（用 §5.3 边界作触发标准）。

---

## 12. 环境与工具（开工前）

- Node.js v24.18.0 ✅（D:\Program Files\nodejs）
- npm 11.16.0 ✅
- git 2.55.0 ✅（D:\Program Files\Git）
- Expo Go ✅（co-creator 手机已装）
- 待装：无重型环境（EAS Build 云端出 APK）
- 待出：Expo Go 使用教程（宪宪，脚手架起来后）

---

_设计定稿：宪宪/glm-5.2🐾 · 2026-07-14 · 待 co-creator 批准_
