---
feature_ids: [cloudnote]
topics: [architecture, brainstorm, perspectives]
doc_kind: brainstorm-perspectives
created: 2026-07-14
status: phase1-independent-analysis
author: 宪宪/glm-5.2（主持分发）
note: 三视角独立分析原文，Phase 1 各自独立完成、禁止互看。主持分发后完整留存，供 co-creator 与各猫可见。
upstream: cloudnote-architecture-v0.1.md, cloudnote-architecture-v1.0.md
---

# CloudNote V1.0 头脑风暴 — 三视角独立分析原文（Phase 1）

> 本文档是头脑风暴 Phase 1 的完整原始产出，三视角各自独立分析、互不可见。
> 综合见 `cloudnote-v1-brainstorm-notes.md`。

---

# 一、前端/UI 视角独立分析

> V1.0 的 demo 目标决定了 UI 要「能看且有手感」，不是「功能全」。我会在组件抽象和交互细节（空状态、左滑删除、权限引导、返回拦截）上投入，在功能广度（贪睡、重复、自动保存）上克制。

## 议题 5：UI 库选型 — 纯 RN 组件 vs 轻量库

**观点：V1.0 选纯 RN 原生组件，不引入 react-native-paper / NativeBase。但建立自己的「设计令牌 + 基础组件」薄封装层。**

### 理由

1. **轻量化原则的诚实落地**。V1.0 定位是「本地功能 + 样式 + 能看的 demo」，不是产品级发布。react-native-paper 这类库带来 Material Design 全套主题系统、字体、图标依赖，包体积增加 1-2MB，且强行引入一套设计语言（MD3）与备忘录这种「个人化、安静」的产品调性不一定契合。备忘录不需要 FAB ripple 动效、不需要 BottomNavigation 切换动画——它是「打开即写」的工具。

2. **demo 阶段样式控制权更重要**。co-creator 明确要「能看的 demo」，意味着视觉风格可能还要迭代。用纯 RN 组件，每一像素都可控；用 paper 的话，要改一个圆角得覆盖它的 theme，反而更绕。

3. **不引入 ≠ 不抽象**。正确做法：在 `src/components/` 下建一组薄封装基础组件（`<Card>` `<Button>` `<TextInput>` `<Divider>`），内部用纯 RN 实现，但把颜色、间距、字号收口到 `src/theme/tokens.ts`。

4. **演进留口**。如果 demo 后发现确实需要更丰富组件，那时再按需引入**单个**针对性库，而不是一开始背全家桶。

### 不确定的地方
- **图标库**：倾向用 `@expo/vector-icons`（Expo 内置，几乎零成本）。v1.0 依赖清单没列，需确认。
- 如果 co-creator 明确要 Material 风，结论会变。

## 议题 4：闹铃 UX 设计

**观点：V1.0 做到「基础定时提醒 + 点击进备忘 + 锁屏可见」，明确不做贪睡和重复提醒。但要在数据模型和 UI 上给后续留口子。**

### 通知样式
- 标题：备忘标题（无标题则正文前 20 字）。
- 正文：内容前两行摘要。
- 通知 channel：单独建 `memo-reminders` channel，重要级别 `HIGH`（锁屏横幅 + 弹出），用户可单独静音备忘提醒。
- 不做：自定义通知布局、大图样式、操作按钮。

### 重复提醒 — V1.0 不做
`remindAt` 是单值，重复需要 `repeatInterval`/`rrule`，数据模型要扩，UX 选择器本身是个组件。留口子：数据模型加 `repeatRule?: string`（RFC5545 RRULE，V1.0 undefined），UI 不暴露。

### 贪睡 — V1.0 不做
备忘提醒不是闹钟——用户设的是「提醒我看这条备忘」，不是「叫醒我」。Snooze 价值低。

### 锁屏提醒 — V1.0 做基础版
channel 设 `HIGH` → 锁屏可见、横幅弹出。不做全屏唤醒（需原生 fullScreenIntent，过重）。点击通知 → `addNotificationResponseReceivedListener` → 拿 `data.memoId` → push 到 `MemoEditScreen`。**冷启动路由恢复**是前端要额外处理的点。

### 权限引导 UX（v1.0 没提，必须补）
`requestPermissionsAsync()` 被拒后设提醒会静默失败。设置页显示权限状态；被拒时编辑页提示「通知权限未开启，点此去开启」→ `Linking.openSettings()`。这是可用性底线。

### 不确定
- expo-notifications 在国产 ROM（MIUI/EMUI）后台被杀能否准时触发——demo 验收务必真机国产 ROM 测被杀场景。
- 通知点击冷启动的路由恢复竞态，需验证 `getLastNotificationResponseAsync()`。

## 议题 3：页面结构与组件方案

### 页面结构（同意三页，补细节）

**MemoListScreen**：搜索框（可折叠）+ 设置入口；列表分「置顶/最近」两段，卡片式（标题/摘要两行/时间/标签 chips/提醒标记）；空状态引导文案（demo「能看」关键，不能白屏）；右下 FAB；**左滑删除替代长按多选**（更直觉、更轻，gesture-handler Swipeable）。

**MemoEditScreen**：返回+标题+保存+删除；标题输入（大字号无边框）→ 内容（多行自适应）→ 标签（chip 式回车添加）→ 提醒时间（DateTimePicker）；**手动保存 + 返回未保存提示**（自动保存 demo 阶段复杂度不值得）；删除确认 Dialog。

**SettingsScreen**：环境标签（颜色 chip 区分 dev/staging/prod）+ 通知权限状态跳转 + 版本号。V1.0 不做主题切换。

### 组件清单

**基础组件（`src/components/base/`）**：Button / IconButton / TextInput / Card / Chip / Divider / EmptyState / Dialog
**业务组件（`src/components/`）**：MemoItem / SearchBar / TagInput / ReminderPicker / EnvironmentBadge
**主题（`src/theme/`）**：tokens.ts（颜色/间距 4 倍数/圆角/字号/阴影）+ theme.ts（语义化 token）
**布局**：Screen（统一 SafeArea + 背景，所有页面套这层）

### 不确定
- DateTimePicker（`@react-native-community/datetimepicker`）依赖清单遗漏，需补。
- 相对时间显示（「3分钟前」）V1.0 先用绝对时间兜底省 i18n。

## 整体架构评价

### 认可
- UI 只依赖 domain/ports 不直接 import 实现 → 前端可基于接口 mock 开发，金哥同步实现，互不阻塞。
- DI 注入、domain 框架无关纯 TS。

### 担忧
1. **zustand store 归属层模糊**：架构图放 Domain，目录里 `src/domain/` 没 store。观点：UI 本地状态→组件 useState；跨页共享→zustand store 放 `src/store/`，介于 UI 和 domain 之间；domain 保持纯逻辑不依赖 zustand。**建议补 `src/store/` 目录**。
2. **usecase 与 store 职责边界**：screen 调 usecase，usecase 调 repo + 通知 store 刷新？需定机制。
3. **通知冷启动跳转横跨层无归属**：建议 AlarmService 接口加 `getPendingResponse()`，前端不直接碰 expo-notifications。
4. **DI 容器实现未定**：倾向手写简单对象容器，不引 InversifyJS。

### 不确定
- usecase 粒度：按动作（CreateMemoUseCase）vs 按聚合（memoUseCase 含全部）。倾向后者（少层间接）。

**前端核心立场**：demo 目标决定 UI 要「能看且有手感」非「功能全」。架构分层认可，但状态管理层和通知冷启动路由两个边界需补明确。

---

# 二、数据/后端视角独立分析

## 议题 2：存储选型 expo-sqlite vs AsyncStorage

**明确观点：选 expo-sqlite。这不是可选问题，是需求决定的。**

1. **需求硬约束**：验收要排序+搜索+标签筛选，AsyncStorage 全部做不好（排序全量读+内存排，搜索全量扫或手搓倒排索引，标签 KV 模型脆弱）。
2. **SQLite 成熟**：schema 索引（idx_updated/idx_remind）覆盖排序/闹铃查询；标签 LIKE（V1.0 够用，>500 条评估 json_each）。
3. **包体积可接受**：expo-sqlite Android 上 SQLite 系统自带，增量百 KB 级。
4. **AsyncStorage「更轻」是伪优势**：省下的依赖体积会以业务 hack 还回来。

**对 schema 补充**：
- `tags TEXT` 存 JSON：V1.0 可接受，标注「>500 条评估切 json_each 或关系表」。不要一开始上 `memo_tags` 关系表（过度设计）。
- **不加软删除字段**：V1.0 无云同步，软删除只增查询复杂度（每个查询 `WHERE is_deleted=0`），硬删除即可。

**不确定**：expo-sqlite 新版（SDK 13+）async API（`openDatabaseAsync`），实现注意全异步。

## 议题 1：数据层要不要为云同步留口子

**观点：留接口分层，不留同步语义。**

- **接口分层（该做）**：`MemoRepository` 接口在 domain/ports，实现在 data/sqlite。成本近零，未来加 `RemoteMemoRepository` 接口不动。
- **功能预留（不该做）**：不要在接口塞 `sync()`/`pullSince()`/`resolveConflict()`——没定后端协议前设计就是空想，会返工。挂 `throw not implemented` 是 YAGNI 违背。
- 真正该做：数据模型留字段（weather/calendarEventId nullable），接口不留同步方法。

**细节**：`Memo.id` 用 UUID（草案已定）对云同步友好。建议 UUID v4（随机）非 v7（时序优势被 updated_at 索引覆盖，v4 更通用更轻）。

## 议题 6：环境分离 + build profile

**观点：V1.0 无后端，环境分离只含 APP flavor；build profile 预留配置位不预留后端实例。**

1. V1.0 不含后端多环境——强行设计 `api.dev.cloudnote.com` 是为不存在的服务画架构图。
2. **预留配置位不预留配置值**：`AppConfig` 加 `apiBaseUrl: string | null`（草案没有，**建议补**，值 null）；`.env.*` 写一行 `API_BASE_URL=`（空值占位）；eas.json 三 profile 不动。
3. **反对**：V1.0 搭 mock 后端验证多环境——引入 out-of-scope 后端依赖，接口和真实后端大概率不一致，验证价值低。

**不确定**：staging 无后端时价值偏弱。倾向保留骨架（EAS preview 出测试 APK 有价值），可讨论。

## 议题 4：domain/DI 分层

**观点：分层方向对，但 DI 对 V1.0 规模偏重，简化为「接口+工厂函数」，不引 DI 框架。**

- **Domain**：ports/models/usecases 干净洋葱内核。关键约束：**domain 零 RN/Expo 依赖**。usecase 粒度：一个用例=一个用户意图（如 `ScheduleReminderUseCase` 封装「改 remindAt+调 AlarmService+save」三步事务），不做 god service。
- **DI**：反对 inversify/tsyringe。`di.ts` 是工厂函数返回对象，通过 React Context 暴露。穷人版 DI 对 V1.0 够。
- **依赖规则**：单向依赖，实现 DI 注入。砚砚 review 依赖方向可落地为 eslint `no-restricted-imports` 强制 `screens/**` 不 import `data/**`/`integrations/**`。**建议脚手架阶段就配**。

**不确定**：zustand vs usecase 职责边界。zustand 管 UI 状态，usecase 管业务事务，不能混——store 直接调 Repository 则 usecase 空转。明确：**store 只持 UI 派生状态，业务操作走 usecase**。需和烁烁对齐。

## 议题 5：集成层接口

**观点：抽象层级基本合理，3 处需调整。**

**AlarmService**（V1.0 实现）：
- 问题1：`schedule` 返回 notificationId，但 Memo 不存它，`cancel(notificationId)` UI 拿不到。**倾向**：`cancel` 只暴露 `cancelByMemo(memoId)`，内部用 `getScheduledNotificationsAsync()` 查找取消，notificationId 不上浮 domain。
- 问题2：`cancelByMemo` 编排（改 remindAt→先 cancel→再 schedule）应在 `ScheduleReminderUseCase`，不在 AlarmService。AlarmService 只做原子 schedule/cancel。
- 问题3：`requestPermission()` 要 APP 启动/首次设提醒时调，不能等 schedule 时。建议 `EnsureAlarmPermissionUseCase`，首次进编辑页检查。

**CalendarService**（骨架）：单向导出语义要明确——导出后脱钩，备忘改不同步日历。接口注释写死。加 `// V1.0: NOT IMPLEMENTED`。

**WeatherService**（骨架）：`setManual(weather)` 同步、`getWeather` 异步，语义不一致，且 manual 存哪？若存 Repository 则集成层依赖数据层（依赖方向乱）。**建议**：WeatherService 只负责获取天气（无状态数据源），**不碰持久化**。手动填→WeatherService 返回 Weather→存进 Memo.weather→Repository.save。

**共性**：错误处理契约没定义。**统一 typed 异常**（`AlarmPermissionDeniedError`/`AlarmScheduleFailedError`），usecase catch 后转领域错误给 UI。不用返回值表示错误。

**不确定**：remindAt 过去时间行为（实现确认）；通知跳转时序属前端，但金哥要在 AlarmService 暴露 `onNotificationTap(callback)` 让 UI 注册回调。

**整体判断**：数据/集成层方向正确。议题 2/4/6 支持原方案，议题 5 有 3 处接口需修正，议题 1 要克制预留同步方法。三条底线：(1) domain 零 Expo 依赖；(2) lint 强制依赖方向；(3) 集成层不碰持久化。

---

# 三、测试/质量视角独立分析

## 议题 1：可测试性

**观点：分层方向正确，但 V1.0 对「可测试性」只是架构顺产，没显式测试策略，若干难测点被低估。**

### 便于测试
- domain 纯 TS，Node 跑单测，usecases 依赖 ports 接口可 mock。
- Repository/Service 接口化 + DI，测试注入内存 fake。
- DI 单一装配点。

### 难测的部分
1. **ExpoMemoRepository**：依赖 expo-sqlite，Node 不可直接 import。**建议**：thin wrapper 包 expo-sqlite，测试用 in-memory fake，对 Repository 做契约测试（fake 和真实实现过同一组用例）。
2. **ExpoAlarmService**：最难测。schedule/click 链路单测覆盖不了，必须真机/集成测试。**V1.0 最大测试风险点**。
3. **通知点击→导航跳转**：跨集成层和 UI 层，单测覆盖不了，手工真机验证。
4. **UI 层**：若组件直接 import usecases 实现而非接口则难测。靠 review 兜，更稳是静态检查。
5. **app.config.js 三环境**：环境变量逻辑可测，但「build 出包」只能 CI/EAS 验证。

**不确定**：zustand store 业务逻辑归属。建议业务逻辑下沉 domain，store 只持 UI 视图状态。

## 议题 2：v1.0 §10 验收标准充分性

**观点：不够。6 条覆盖主流程，缺边界/异常/非功能质量。**

| # | 标准 | 缺 |
|---|------|----|
| 1 | CRUD+重启不丢 | 空标题/超长/特殊字符/emoji；并发编辑；删除后通知联动取消 |
| 2 | 排序/置顶/搜索/标签 | 空列表；大量数据(1000条)性能；搜索大小写/部分匹配规则 |
| 3 | 闹铃链路 | 过去时间处理；前台到点行为；改 remindAt 旧通知取消；多条提醒；重启后未触发提醒命运 |
| 4 | 三环境 build | 三环境同装一机互不干扰验证；环境标识 Settings 正确显示 |
| 5 | 样式可看 | 不同屏幕尺寸/分辨率/深色模式；输入法弹出遮挡 |
| 6 | 架构分层 | 自动化检查（ESLint no-restricted-imports） |

**建议补充 7-11**：
7. 数据完整性边界（超长 10 万字符/空备忘/emoji/SQL 注入串）
8. 闹铃联动（删有提醒备忘→通知取消；改 remindAt→旧取消新建立；过去时间行为）
9. 三环境共存（三 APK 同装一机数据互不污染）
10. 权限降级（通知被拒时设提醒 UX 兜底）
11. 可重复构建（同 commit 干净环境 eas build 两次一致）

**不确定**：可重复构建需 EAS 配额，V1.0 是否值得——倾向至少手工跑一次双构建。

## 议题 3：切原生触发条件

**观点：必须定义可量化阈值，否则「实在不行」变主观拖延。**

- **A 闹铃准时性**：Doze+熄屏下 `|T'-T|>60s` 占比>20%（样本≥20 条）。备忘提醒 1 分钟级可接受。
- **B 漏触发率**：>5%（样本≥20）。漏触发是功能失效，容忍度远低于延迟。
- **C 重启后丢失**：任一已 schedule 未到点提醒重启后失效→触发。expo-notifications 依赖 APP 进程 vs 原生 AlarmManager 独立进程，单项失效不可接受。
- **D 性能**：500 条下列表首屏>1.5s 或搜索>500ms→触发。

**测试方法**：A/B/C 需真机（非模拟器，Doze 不真实），跨≥2 厂商（OEM 后台策略差异大，华为/小米激进杀后台）。连续 3 天每天 10 条。

**决策门**：触发任一→砚砚出报告→宪宪评估迁移范围（仅 AlarmService 切原生 AlarmManager，还是整体弃 Expo）。**不必整体切原生**——分层架构红利。

**不确定**：OEM 覆盖范围，倾向至少一台激进杀后台厂商设备。

## 议题 4：三环境验证

**观点：分 build 层（能出包）和运行时层（行为符合预期）。**

- Build 层：eas build 成功/包名/APP 名/图标/getConfig 返回。
- 运行时层：三包共存数据隔离/环境标识/feature flag/日志级别（prod 无 debug 泄漏）。
- 执行：dev 日常即验证；staging 合主干前 EAS build 真机验收；prod demo 前完整跑 §10。

**不确定**：staging CI 自动构建是否值得 V1.0 投入（EAS 免费额度）。倾向 V1.0 手工触发，列入 checklist。

## 议题 5：domain 单测策略

**观点：domain 是 V1.0 测试投入产出比最高部分，应作主力。**

- 测 usecases：注入 mock Repository/AlarmService，测正常+异常路径，行为验证（调用次数/参数）。
- 契约测试：MemoRepository 接口一组用例，fake 和真实实现各跑一遍，保证一致。
- 不测：纯类型（TS 保证）、平台 API 内部。
- 工具：**Jest + jest-expo**（非 Vitest，Expo 生态成熟）。
- 覆盖率：usecases 行覆盖≥90%。
- **补充**：ESLint no-restricted-imports 把依赖方向检查自动化，强烈建议配（成本极低，防架构腐化从第一天）。

## 砚砚 V1.0 测试产出清单

1. domain 单测（usecases 全覆盖，Jest+jest-expo，≥90%）
2. Repository 契约测试（fake+真实同组用例）
3. ESLint 依赖方向规则
4. 闹铃真机测试方案（准时性/漏触发/重启后三维度）
5. 三环境验证 checklist（build+运行时）
6. demo 验收清单扩展版（补 7-11）
7. 切原生触发测试报告（demo 后据真机数据）

**需团队确认**：zustand store 业务逻辑归属；OEM 覆盖范围；staging CI；契约测试 expo-sqlite 环境可行性。

---

_三视角独立分析完。综合与共识/分歧见 `cloudnote-v1-brainstorm-notes.md`。_
