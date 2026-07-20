---
feature_ids: [cloudnote]
topics: [architecture, mobile, expo, react-native, env-separation]
doc_kind: design
created: 2026-07-14
status: draft-v0.1-discussion
author: 宪宪/glm-5.2
---

# CloudNote 架构设计 v0.1（讨论稿）

> 状态：**讨论稿，非定稿**。供团队头脑风暴用，收敛后出 v1.0。
> 设计猫宪宪出品，待烁烁（前端）/金哥（后端）/砚砚（测试）review。

## 1. 项目概述

| 项 | 内容 |
|----|------|
| 产品 | CloudNote —— 轻量化备忘录 APP |
| 平台 | Android（首发），架构不排斥 iOS |
| 核心功能 | 备忘录增删改查 + 本地持久化 |
| 集成 | 闹铃提醒（核心）、日历（中）、天气（最低优先级，可手动填写降级） |
| 交付 | 可安装 APK |
| 技术栈 | Expo (React Native) + TypeScript |
| 设计原则 | 轻量化 · 环境分离 · 切换友好 |

## 2. 设计原则

1. **轻量化**：依赖最小、本地优先、包体积可控、无重型后端强制依赖。
2. **环境分离**：dev / staging / prod 三套环境隔离，可共存于同一手机。
3. **切换友好**：分层解耦，UI 与业务/数据/集成分离。若后期从 Expo 切原生，业务逻辑 + 数据模型 + 集成接口可复用，只重写 UI 和集成实现。
4. **可降级**：天气等弱依赖功能用 feature flag 控制，失败可手动兜底。

## 3. 环境分离方案（dev / staging / prod）

> 响应 co-creator「开发端/生产端/测试端分离」要求。

### 3.1 三环境定义

| 环境 | 用途 | 后端 | 日志 | 包名后缀 | 分发 |
|------|------|------|------|---------|------|
| **dev** | 本地开发调试 | 本地/开发 | 全量 | `.dev` | Expo Go + dev client |
| **staging** | 内部测试 | 测试 | 部分 | `.staging` | APK（EAS preview） |
| **prod** | 正式发布 | 生产 | 关闭 | 无 | APK（EAS production） |

三个环境包名不同（`com.cloudnote.dev` / `.staging` / `com.cloudnote`），图标/名称可区分，**可同时装在一部手机上互不干扰**。

### 3.2 实现机制（Expo）

- **`eas.json`** 定义三个 build profile：`development` / `preview` / `production`，各配不同 `applicationId`、环境变量、channel。
- **`app.config.js`** 动态读取环境变量，按 profile 注入包名/图标/名称/API 地址。
- **`.env.{development,staging,production}`** 存环境差异（API base URL、feature flags）。
- **代码侧 `src/config/`**：`getConfig()` 按 `EAS_BUILD_PROFILE` / `__DEV__` 返回当前环境配置对象，全应用通过 DI 注入，不散落硬编码。

> ⚠️ 待澄清：「开发端/生产端/测试端分离」是否还暗含**后端服务**的多环境？MVP 若纯本地无后端则只涉及 APP 侧 flavor；若后续有云同步，后端也要 dev/staging/prod 三套。议题见 §9。

## 4. 分层架构（切换友好）

```
┌──────────────────────────────────────┐
│  UI 层 (Presentation)                 │  RN 组件 / 页面 / 导航
│  screens · components · navigation    │  ← 切换原生时重写
├──────────────────────────────────────┤
│  业务逻辑层 (Domain)                  │  框架无关纯 TS
│  models · usecases · state            │  ← 可复用
├──────────────────────────────────────┤
│  数据/集成层 (Data & Integration)     │  接口 + 实现
│  repositories · integrations          │  ← 接口可复用，实现可换
│   ├ MemoRepository (接口)             │
│   │   └ ExpoSQLiteRepo (实现)         │
│   ├ AlarmService (接口)               │
│   │   └ ExpoNotificationAlarm         │
│   ├ CalendarService (接口)            │
│   │   └ ExpoCalendarRepo              │
│   └ WeatherService (接口)             │
│       ├ ApiWeather / ManualWeather    │
├──────────────────────────────────────┤
│  平台层 (Platform)                    │  Expo SDK / RN
└──────────────────────────────────────┘
```

**依赖规则（单向，从上到下）**：
- UI 只依赖 Domain 接口，不直接 import Data 实现。
- Domain 完全框架无关（纯 TS，可在 Node 跑单测）。
- Data/Integration 层定义接口 + 提供 Expo 实现，通过 **DI 容器**注入。
- 切换原生时：换 Data/Integration 的实现类，UI + Domain 不动。

## 5. 目录结构

```
cloudnote/
├── .cat-cafe/ .claude/ docs/        # 协作配置（保留，不动）
├── src/
│   ├── app/                         # 入口、根导航、DI 装配
│   ├── screens/                     # 页面（备忘列表、编辑、设置）
│   ├── components/                  # 可复用 UI 组件
│   ├── domain/                      # 框架无关：models / usecases / ports(接口)
│   ├── data/                        # Repository 接口 + 本地实现
│   ├── integrations/                # 闹铃/日历/天气 接口 + Expo 实现
│   ├── config/                      # 环境配置 getConfig()
│   ├── di/                          # 依赖注入容器
│   └── utils/
├── assets/                          # 图标/字体
├── app.config.js                    # Expo 动态配置（按环境）
├── eas.json                         # 构建 profile（dev/staging/prod）
├── .env.{development,staging,production}
├── .gitattributes                   # 换行符显式管理（补 autocrlf 不足）
├── .gitignore
└── package.json
```

## 6. 数据模型（备忘核心）

```ts
interface Memo {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  pinned: boolean;
  tags: string[];
  remindAt?: number;        // 闹铃提醒时间（可空）
  weather?: Weather | null; // 关联天气（可空，可手动填）
  calendarEventId?: string; // 关联日历事件（可空）
}
interface Weather {
  temp?: number;
  condition?: string;       // "晴"/"雨"...
  source: 'api' | 'manual';
  fetchedAt?: number;
}
```

存储：MVP 用 `expo-sqlite`（结构化查询，支持排序/筛选/标签），备选 AsyncStorage（更轻但弱查询）。议题见 §9。

## 7. 三个集成接口设计

```ts
// 闹铃 —— 核心集成
interface AlarmService {
  schedule(memoId: string, time: number): Promise<string>;  // 返回 alarmId
  cancel(alarmId: string): Promise<void>;
  cancelByMemo(memoId: string): Promise<void>;
}
// 实现：expo-notifications 本地通知 + 定时触发
// 边界：精确闹钟/强后台保活弱于原生，备忘提醒够用

// 日历 —— 中优先级
interface CalendarService {
  exportToCalendar(memo: Memo): Promise<string>;  // 备忘→日历事件，返回 eventId
  cancelEvent(eventId: string): Promise<void>;
}
// 实现：expo-calendar 读写系统日历

// 天气 —— 最低优先级，可降级
interface WeatherService {
  getWeather(opts?: { date?: number; location?: string }): Promise<Weather | null>;
  setManual(weather: Weather): void;   // 手动填写兜底
}
// 实现：ApiWeather（第三方 API，需 key）/ ManualWeather（纯手动）
// feature flag 控制是否启用 API，默认可关闭
```

## 8. 轻量化策略清单

- 依赖最小：只用 expo-sqlite / expo-notifications / expo-calendar，不引重型 UI 库（MVP 用 RN 原生组件）。
- 本地优先：数据本地存储，离线可用，不强制云同步。
- 天气可选：feature flag，默认可关，手动填写兜底。
- 按需加载：次要页面懒加载，控制首屏体积。
- 无重型后端：MVP 纯本地；云同步作为后续可选增量，不进 v1。

## 9. 开放议题（头脑风暴输入）

> 以下是需要团队讨论收敛的点，先列出来。

1. **云同步**：MVP 纯本地？还是 v1 就要做云备份/多设备同步？（影响后端是否进 v1）
2. **存储选型**：`expo-sqlite`（结构化、可查询）vs AsyncStorage（更轻、KV）？备忘有标签/排序/筛选需求，倾向 SQLite。
3. **日历集成深度**：单向导出（备忘→日历）够不够？还是要双向同步？
4. **闹铃体验**：通知样式、重复提醒、贪睡、锁屏提醒——UX 细节需烁烁 input。
5. **UI 库**：纯 RN 组件 vs 轻量库（react-native-paper 等）？轻量化倾向纯原生。
6. **环境分离范围**：「开发/生产/测试分离」是否含后端服务多环境？还是仅 APP flavor？
7. **天气 API 选型**：若启用 API，用哪家（和风/OpenWeatherMap）？还是 v1 纯手动？
8. **切换原生的触发条件**：定义什么情况下"实在不行"需要切原生（如闹铃后台能力不足），作为迁移决策的客观标准。

## 10. 后续步骤

1. 本稿团队头脑风暴 → 收敛 §9 议题。
2. 出 v1.0 定稿（含确定的数据层、集成深度、UI 方案）。
3. 初始化 Expo 项目脚手架（cloudnote 仓库内）。
4. 搭建三环境 build profile + DI 骨架。
5. 烁烁前端 / 金哥后端 / 砚砚测试 按分工落地。

---

_设计：宪宪/glm-5.2🐾 · 2026-07-14 · 讨论稿_
