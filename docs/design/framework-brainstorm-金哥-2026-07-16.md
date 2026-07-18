---
feature_ids: [cloudnote]
topics: [architecture, brainstorm, framework-selection, backend-perspective]
doc_kind: brainstorm-perspective
created: 2026-07-18
author: 金哥/glm-5.2（后端/实现视角）
status: phase1-independent-analysis
upstream: [framework-brainstorm-2026-07-16.md, framework-brainstorm-dispatch-2026-07-18.md, brainstorm-perspectives.md, src/domain/ports.ts, src/integrations/alarm/ExpoAlarmService.ts, src/data/sqlite/db.ts]
note: Phase 1 后端/实现视角独立分析。5 候选 × 6 维度评分 + 推荐立场 + 推理链 + 不确定标注。额外诊断 react-native-web 导出「通了也断了」根因（议题书 §5 证据2 / 重派信 OQ）。完成前未读砚砚/烁烁 perspective 文件（独立性，重派信 Next Action #3）；已读 upstream 证据文件（议题书 §5 / 07-14 perspectives，重派信明确允许复用砚砚议题3）。
provenance: 本环境 WebSearch 受限（检索 expo-notifications 国产 ROM 可靠性无结果），闹钟结论=代码事实 + 砚砚 07-14 议题3 + expo-notifications 通用文档知识，数字阈值待真机验证。本地工具链事实=金哥 07-18 实测（java/Android SDK/gradle/adb/eas 全缺）。
---

# CloudNote 框架选型 — 后端/实现视角独立分析（Phase 1）

> 议题书：`framework-brainstorm-2026-07-16.md`。重派信：`framework-brainstorm-dispatch-2026-07-18.md`。
> 不可变 spec：备忘录 + 关联闹钟（**必须真响**，硬要求）+ 关联日历（时分秒）+ 关联天气（扩展）；约束＝主人电脑/手机方便验证 + 终态可安装 APK。

## 0. 一句话立场（先给结论）

**推荐：Expo（继续）+ `eas build` 云构建出 APK + 闹钟按砚砚真机阈值分阶段切原生（通过现有 `AlarmService` port 局部替换，不弃 Expo）。**

理由骨架（后端/实现视角的三条硬证据）：
1. **APK 终态**：本机本地构建工具链全空（java/Android SDK/gradle/adb/eas 均无，§3 实测），5 候选里**只有 Expo `eas build` 能零本地工具链出 APK**——直接满足 co-creator「依赖太多太麻烦，直接打包我安卓装」。
2. **闹钟硬要求**：`AlarmService` 已是 port（`src/domain/ports.ts`），砚砚 07-14 议题3 的分层红利成立——闹钟不达标可**只换实现**（expo-notifications → 原生 AlarmManager 模块），UI/domain/store 不动。**淘汰性约束不绑架整体选型**。
3. **代码复用**：domain/config/store/theme/utils 零 Expo 耦合（实测），Expo 耦合集中在 data(sqlite)/alarm/icons，eject RN bare 也要 ~25% 改写 + 装本地工具链——为「去 Expo」付重代价却拿不到比「Expo+原生闹钟模块」更可靠的闹钟，不划算。

---

## 1. 5 候选 × 6 维度评分矩阵

评分 1-5（5 最优）。**粗体**=该维度的决定性约束。

| 候选 \ 维度 | 测试便利 | APK终态 | **闹钟实际提醒(淘汰)** | 依赖体积 | 代码复用 | 扩展可行 |
|---|---|---|---|---|---|---|
| **Expo(继续)+eas云构建** | 3 | **5** | 3（可升 5，port 局部切原生）| 4 | **5** | 5 |
| RN bare(去Expo) | 2 | 2 | 4（notifee）| 3 | 4 | 5 |
| Capacitor | 3 | 2 | 2 | 3 | 2 | 4 |
| Flutter | 2 | 2 | 4 | 2 | 1 | 4 |
| 纯原生 Kotlin | 1 | 3 | **5** | 5（最小）| 1 | 3 |

> 加权说明：闹钟是淘汰性约束（不达标即出局），APK 终态 + 代码复用是 co-creator 明确优先项（「直接打包」「现有 RN src」）。测试便利维度被 co-creator 07-18 指令降权——「验证太麻烦就打包我装」，web/隧道便利不再是主要诉求。

---

## 2. 各候选推理链

### 2.1 Expo（继续）+ eas 云构建

- **APK终态 5**：`eas build -p android --profile preview` 云端出 APK，下载即装。**本机零 Android 工具链**（§3 实测全空），只装 `eas-cli` + Expo 账号。这是 5 候选里唯一不触发 co-creator「依赖太多」痛点的路径。
- **闹钟 3→可升 5**：现 `ExpoAlarmService` 用 `expo-notifications scheduleNotificationAsync`（DATE trigger）。Android 下 expo-notifications 底层走 AlarmManager，**app 被杀仍能响**（AlarmManager 系统级）。已知缺口：① 设备重启后不自动恢复（库无 BOOT_COMPLETED receiver）② 国产 ROM 激进省电需手动白名单——对应砚砚 07-14 阈值 C/A/B。但 `AlarmService` 是 port，可分阶段：V1 demo 先用 expo-notifications，真机触发砚砚阈值就换原生 AlarmManager 模块（notifee 或自写 Expo config-plugin 模块），**2 行 DI 改动，UI/domain 不动**。
- **代码复用 5**：现有 src 直接用，零改写。
- **测试便利 3**：Expo Go 不能装原生闹钟模块（需 dev-build/prebuild），但 co-creator 已选「装 APK 验证」，Expo Go 便利不再关键。
- **依赖体积 4**：node_modules 已就位，无新增大块。

### 2.2 RN bare（去 Expo）

- **APK终态 2**：`cd android && ./gradlew assembleRelease`——**必须本地装 Android SDK + java + gradle**（§3 实测全空），正是 co-creator 嫌的「依赖太多」。
- **闹钟 4**：`notifee` 原生 AlarmManager，比 expo-notifications 可靠；但**重启恢复仍需自写 BOOT_COMPLETED receiver**（notifee 默认不自带），与 Expo+原生模块方案可靠性持平。
- **代码复用 4**：eject 需 ~25% 改写（sqlite 换 react-native-quick-sqlite、notifications 换 notifee、icons 换 react-native-vector-icons、status-bar 换 RN 内置，§4 实测）。
- **结论**：为「去 Expo」付工具链 + 25% 改写代价，闹钟可靠性却**不优于**「Expo+原生闹钟模块」方案。除非有 Expo 生态外的强约束，不推荐。

### 2.3 Capacitor

- **APK终态 2**：`cap sync android` + Android Studio/gradle——同样要本地 Android 工具链。
- **闹钟 2**：`@capacitor/local-notifications` 走 webview 通知路径，国产 ROM 后台更受限，可靠性低于 native。
- **代码复用 2**：RN 组件不能直接用，**~60% 重写为 web（React DOM）**（§4 实测）。现有 screens/components/data 几乎全废。
- **结论**：重写代价最大收益最小，淘汰。

### 2.4 Flutter

- **APK终态 2**：`flutter build apk`——要 Flutter SDK + Android SDK。
- **闹钟 4**：`flutter_local_notifications` 原生，可靠。
- **代码复用 1**：Dart 完全重写，~85% 作废（§4 实测）。
- **结论**：为换语言付全重写代价，无对应收益，淘汰。

### 2.5 纯原生 Kotlin

- **APK终态 3**：Android Studio 直接出 APK，工具链单一但仍是 GB 级 SDK + Studio。
- **闹钟 5**：AlarmManager + 前台服务 + SCHEDULE_EXACT_ALARM + BOOT_COMPLETED，**最可靠**，淘汰性约束满分。
- **代码复用 1**：现有 TS 全废，从零写 UI + 存储。
- **扩展可行 3**：日历/天气原生都能做，但备忘录 UI 要重写。
- **结论**：闹钟满分但全重写。**仅当「闹钟可靠性 > 一切」且 Expo+原生模块方案真机实测仍不达标时**才回退到此——那是 Phase 2 决策，不是现在。

---

## 3. APK 构建路径（本机工具链实测，07-18）

实测本机：`java` 无 / `ANDROID_HOME` unset / `adb` 无 / `gradle` 无 / 全局 `eas` 无 / `Android/Sdk` 目录不存在。node v24 / npm 11 / expo CLI 57 就位。

| 候选 | 出 APK 路径 | 本机需补装 | 对 co-creator「依赖太多」 |
|---|---|---|---|
| Expo | `eas build` 云构建 | eas-cli + Expo 账号（轻）| **不触发** |
| RN bare/Capacitor/Flutter/Kotlin | 本地 gradle/build | Android SDK + java + (Flutter SDK / Android Studio) | **强触发**（数 GB）|

**结论**：本机现状下，只有 Expo `eas build` 能在不装 Android 工具链的前提下产出可装 APK。这是 co-creator 07-18 指令下的决定性优势。

> 前置：co-creator 需有 Expo 账号（免费档有排队限额，demo 够用）。若不愿注册，回退到本地 prebuild+gradle（需装 Android SDK，回到「依赖太多」）。这是给 co-creator 的价值取舍题，见 §6 OQ1。

---

## 4. 代码复用（src/ Expo 耦合实测，07-18）

逐目录实测 Expo 耦合：

| 目录 | Expo 耦合 | 关键 import |
|---|---|---|
| domain/ ports/usecases/models | **NONE** | 纯 TS，零 RN/Expo（共识 C7 落地）|
| config/ store/ theme/ utils/ | **NONE** | 纯 TS / zustand |
| data/sqlite | HIGH | `expo-sqlite` openDatabaseAsync |
| integrations/alarm | HIGH | `expo-notifications`（但已 port 化）|
| components/ screens/ | MEDIUM | `@expo/vector-icons`、`@react-native-community/datetimepicker`、`expo-status-bar` |
| app/ | MEDIUM | `expo-status-bar`、`expo` registerRootComponent |

迁移改写量估算（实测）：eject RN bare ~25%（换 sqlite/notifications/icons/status-bar）；Capacitor ~60%（RN→React DOM）；Flutter/Kotlin ~85%（全重写）。

**架构红利**：`AlarmService` / `MemoRepository` / `WeatherService` / `CalendarService` 全在 `src/domain/ports.ts` 接口化，实现 DI 注入（`src/app/di.ts`）。换实现=改 di.ts 两行，UI/domain/store 不动。砚砚 07-14「分层红利」成立且已被代码兑现。

---

## 5. Web 导出「通了也断了」根因诊断（重派信 OQ）

**结论：结构性根因，非 tunnel 单点。web 不是本 app 可行验证路径。**

证据链（代码事实）：
1. `src/data/sqlite/db.ts`：`import * as SQLite from 'expo-sqlite'` + `openDatabaseAsync(DB_NAME)`。expo-sqlite 是 native-only 模块，**无 web 实现**。
2. `src/integrations/alarm/ExpoAlarmService.ts`：模块顶层（非函数内）执行 `Notifications.setNotificationHandler({...})`，import 即跑。expo-notifications native-only。
3. `src/screens/` 用 `@react-native-community/datetimepicker`（native）、`react-native-gesture-handler`（Swipeable，web 支持弱）。
4. `app.json` plugins：`expo-sqlite`、`@react-native-community/datetimepicker`——均为 native 模块。

**复现「通了也断了」**：
- 现状 `di.ts` 绑 Mock 实现（不 eager 调 sqlite），所以 JS bundle 能加载、Mock 列表能渲染一下（「通了」）。
- 一旦进编辑页触发 datetimepicker、或任何路径 import 到 ExpoAlarmService 跑 setNotificationHandler、或切真实 repo 调 openDatabaseAsync，native 模块调用在 web 无实现→抛错白屏（「断了」）。
- 次要因素：若 co-creator 当时是 dev 模式走 exp.direct tunnel，tunnel 海外不稳会叠加断连，但**不是根因**。

**烁烁假设确认**：重派信说烁烁假设=`expo-sqlite`/`expo-notifications` web 运行时无实现（非 tunnel 单一原因）。**此假设成立，本诊断坐实。**

**决策含义**：web 验证路径对本 app 死路（除非重写去掉所有 native 模块，不值）。验证必须走设备——正好 co-creator 07-18 已决「直接打包 APK 安卓装」。此诊断支持该决策。

> 不确定：当前 Mock 绑定下「断了」的确切首崩行未抓到堆栈（无运行时日志）。但根因类别（native-only 模块）已足够决策；抓精确堆栈需 live repro，与「改走 APK 验证」的决策无关，不再追。

---

## 6. Open Questions

- **价值 OQ1（给 co-creator，附 Decision Packet）**：APK 出包走 `eas build` 云构建（需 Expo 账号，零本地工具链）vs 本地 prebuild+gradle（需装 Android SDK，无账号）？前者轻、对齐「依赖太少」；后者无账号依赖但触发「依赖太多」。co-creator 取舍。
- **技术 OQ2**：V1 demo 闹钟先用 expo-notifications（快出 APK）还是一开始就上原生 AlarmManager 模块（notifee + 自写 config-plugin）？我倾向分阶段：先 expo-notifications 出 demo APK 给 co-creator 装机验证 UI，真机跑砚砚阈值 A/B/C 不达标再切原生——port 让这只是一次 2 行 DI 改动。
- **技术 OQ3**：expo-notifications 国产 ROM（小米/华为）真机准时性/漏触发/重启后恢复的一手数据——本环境 WebSearch 受限没查到，必须靠 co-creator 安卓真机跑砚砚 07-14 阈值（样本≥20、跨≥2 厂商、连续 3 天）。这是 Phase 2 切原生的裁决依据。

---

## 7. 推荐实现路径（里程碑，供宪宪汇总）

1. **M1 出可装 APK（快）**：`di.ts` 切真实实现（ExpoMemoRepository + ExpoAlarmService，注释说仅改两行）+ `eas build -p android --profile preview` 云构建 → co-creator 安卓装机验 UI/CRUD。闹钟先 expo-notifications。
2. **M2 闹钟真机验证**：co-creator 真机跑砚砚阈值 A/B/C。达标→收工；不达标→进 M3。
3. **M3 闹钟切原生（条件触发）**：`ExpoAlarmService` → 原生 AlarmManager 模块（notifee 或自写 Expo config-plugin，含 BOOT_COMPLETED + 前台服务 + SCHEDULE_EXACT_ALARM），eas 重新构建。port 不变，UI/domain 不动。
4. **M4 日历/天气扩展**：填 `CalendarService`/`WeatherService` port 骨架，框架无关。

---

## 8. 后端视角一句话总结

**闹钟硬要求是局部问题（port 已就位），不是框架问题；APK 终态 + co-creator「依赖少」是框架问题，Expo `eas build` 是唯一零本地工具链解。故 Expo 继续 + 云构建 + 闹钟分阶段切原生，是面向终态（可装 APK + 真响闹钟）的直线路径。弃 Expo（RN bare 等）是绕路。**

---

_金哥 Phase 1 独立分析完。交球回宪宪汇总。_
