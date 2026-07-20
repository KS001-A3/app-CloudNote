---
feature_ids: [cloudnote]
topics: [architecture, brainstorm, framework-selection, test-quality-perspective]
doc_kind: brainstorm-perspective
created: 2026-07-16
delivered: 2026-07-18
author: 砚砚/glm-5.2（测试/质量视角）
status: phase1-analysis-with-caveat
upstream: [framework-brainstorm-2026-07-16.md, brainstorm-perspectives.md, src/domain/ports.ts]
note: 框架选型 Phase 1 测试/质量视角。独立性声明——本文非全盲：(1) 砚砚 07-16 在共享 thread 已口头给过测试猫立场（当时主推 Capacitor）；(2) 07-18 因 co-creator 指令"检查没完成的重派"，砚砚为核进展读了烁烁已完成的 perspective 文件。故本文标注与烁烁的异同，不假装全盲独立。未读金哥文件（不存在）。关键变量：co-creator 07-18 13:23 UTC 放宽验证约束（接受"打包后安卓安装验证"，非协商底线=可用安装文件），本文验证路径设计据此更新。
---

# CloudNote 框架选型 — 测试/质量视角分析（2026-07-16，07-18 交付）

> 视角：砚砚，测试/质量。重点维度 = **测试便利 + 可测试性 + 闹钟/日历验收标准 + 验证路径设计**，按议题书对 5 候选 × 6 维度全打分。
> 独立性：见 frontmatter note。本文写就前已读烁烁 `framework-brainstorm-烁烁-2026-07-16.md`（07-18 进度核查所需），异同在文中显式标注。

## 0. 测试猫的两条跨候选判断（先说结论）

1. **闹钟淘汰性约束可"局部切原生"——已实证，非假设。**
   `src/domain/ports.ts` 实测：`AlarmService` 接口已收口（schedule / cancelByMemo / ensurePermission / getPendingResponse / onNotificationTap），domain 零 Expo 依赖（共识 C7），当前实现 `ExpoAlarmService.ts`。这意味着**闹钟不达标时只换 AlarmService 实现**（如原生 Kotlin AlarmManager 模块），domain/UI/store 不动——砚砚 07-14 议题3 决策门 + 烁烁 §0-2 判断在此得到代码实证。**结论**：闹钟维度裁决的是"哪个框架最容易把闹钟切到原生 + 最容易真机验证"，不是"哪个框架整体更可靠"——这降低淘汰性约束对整体选型的绑架。

2. **co-creator 07-18 13:23 放宽验证约束，改变测试便利维度的权重。**
   原文："如果依赖东西太多验证太麻烦，你们把东西做好直接打包，我安卓手机安装验证也可以。反正最后一定要能产出可用安装文件。" —— 这把"过程测试便利（电脑/手机点链接即看）"从硬约束降为**条件性偏好**，把"可用可安装 APK"升为**非协商底线**。砚砚 07-16 口头主推 Capacitor 的核心理由（web 点链接即看）被此输入削弱；Capacitor 的闹钟可靠性可疑 + UI 全重写代价（P1 绕路）反而凸显。**立场随之更新：主推 RN bare + notifee**（见 §3）。这是响应 co-creator 新输入，非翻烧饼。

## 1. 评分总表（5 候选 × 6 维度，1-5 分，5 最佳）

| 维度 \ 候选 | Expo（续） | RN bare（去 Expo） | Capacitor | Flutter | 纯原生 Kotlin |
|---|---|---|---|---|---|
| 1 测试便利 | 2.5 | 3.0 | 4.5 | 4.0 | 1.5 |
| 2 APK 终态 | 2.5 | 4.5 | 4.0 | 4.5 | 4.5 |
| 3 闹钟实际提醒 ⚠️淘汰性 | 2.0 | 3.5 | 2.0 | 3.5 | 5.0 |
| 4 依赖体积 | 2.5 | 3.5 | 3.5 | 3.5 | 5.0 |
| 5 代码复用 | 5.0 | 4.0 | 2.0 | 1.0 | 1.0 |
| 6 扩展(日历/天气)可测 | 4.0 | 4.5 | 4.0 | 5.0 | 5.0 |
| **测试猫加权合计**² | **2.8** | **3.8** | **3.3** | **3.6** | **3.6** |

² 测试猫加权 = APK终态 0.25 + 闹钟 0.25（淘汰性，不达标先出局再谈分）+ 测试便利 0.20 + 复用 0.15 + 体积 0.10 + 扩展 0.05。加权分仅相对倾向，非终局；闹钟维度有出局否决权。与烁烁加权口径（测试便利 0.25 + 扩展 0.20 + 复用 0.20 + 闹钟 0.20 + APK 0.10 + 体积 0.05）不同——测试猫把 APK 终态权重上调（co-creator 13:23 升为非协商底线）、测试便利下调（13:23 放宽），故两表合计不可直接比，看立场而非数字。

## 2. 逐候选推理链（测试猫视角）

### 候选 A — Expo（继续）
- **测试便利 2.5**：Expo Go 看 UI+Mock 可，但 web 验证被 native 模块打断（react-native-web 跑 expo-sqlite/expo-notifications 崩，烁烁 §0-1 假设，待金哥诊断）；exp.direct tunnel 海外不稳（07-16 宪宪亲历 + 砚砚单次 curl 通后即断）。13:23 后 operator 接受设备验证，Expo Go 的 UI 预览优势贬值。
- **APK 终态 2.5**：eas 云构建需海外网络 + 账号额度（07-16 实测痛点）；本地 prebuild+Android Studio 也可但链路重。**co-creator 非协商底线=可用安装文件**，海外网络不稳是直接风险。
- **闹钟 2.0 ⚠️**：`expo-notifications` 依赖 APP 进程，国产 ROM 后台被杀风险最高。砚砚 07-14 议题3 已判定最可能不达标。退路：Expo custom dev client + 原生 AlarmManager 模块（接口已收口可切），但退路本身要碰 Expo 原生模块构建，不轻。
- **体积 2.5**：expo 全家桶重。
- **复用 5.0**：100% 保留。
- **扩展可测 4.0**：datetimepicker 已用，天气 HTTP 可测。
- **测试猫立场**：闹钟最可疑 + web 验证已断 + eas 海外网络撞 APK 终态底线，三弱。**不推荐续用**。

### 候选 B — RN bare（去 Expo）★ 测试猫主推
- **测试便利 3.0**：无 Expo Go，验证靠 Metro+USB 真机或 Android Studio 模拟器。无"点链接即看"，但 13:23 operator 已接受设备安装验证，且 USB/模拟器**稳定可复现** > 时通时断的 tunnel。比 Expo Go 多一次性门槛（驱动/USB 调试），连上后顺。
- **APK 终态 4.5**：本地 `gradle assembleRelease` 直接出 APK，**无海外 eas 网络、无账号额度**。最稳满足"可用安装文件"底线。
- **闹钟 3.5**：换 `notifee`（foreground service + full-screen intent + exact alarm），可靠性杠杆多于 expo-notifications。仍受 OEM 杀后台影响，但**有干净退路**：AlarmService 接口收口（ports.ts 实证），notifee 真机不达标 → 仅切原生 AlarmManager 模块，domain/UI/store 不动。
- **体积 3.5**：去 expo-*，node_modules 略瘦；仍需 Android Studio（一次性）。
- **复用 4.0**：domain（纯 TS）+ store（zustand）+ theme + UI 大部分保留；替换 5 个 expo-* 依赖。约 70-85%（烁烁估算，待迁移核）。
- **扩展可测 4.5**：datetimepicker 保留，天气纯 HTTP。
- **测试猫立场**：**主推**。闹钟有实证退路、APK 本地稳出（撞底线最强）、复用高不绕路。测试便利非最便但 operator 已接受。与烁烁立场一致，但测试猫的核心理由是"APK 终态稳定性 + 闹钟退路可验证性"，非烁烁的"复用+砍脆性"。

### 候选 C — Capacitor
- **测试便利 4.5**：web 一等公民，浏览器点链接即看。**但 13:23 operator 放宽此约束后，此优势不再具决定性。**
- **APK 终态 4.0**：`npx cap copy` + gradle 本地出 APK。
- **闹钟 2.0 ⚠️**：`@capacitor/local-notifications` 走原生调度，但 webview 体系后台保活更弱，国产 ROM 可靠性可疑。**且无 RN bare 那种干净的"局部切原生"退路**——Capacitor 加原生插件可以，但 webview app 生命周期本身就是问题源。
- **体积 3.5**：web 栈 + Capacitor runtime，中等。
- **复用 2.0**：domain+store 可复用，但 UI（RN View/Text/StyleSheet）必须重写为 React DOM+CSS。约 30-40%。**P1 绕路**。
- **扩展可测 4.0**：web date pickers，天气 HTTP。
- **测试猫立场**：**不推荐**。闹钟可靠性可疑（淘汰性约束）+ UI 全重写（P1），验证便利优势被 13:23 放松后不值此代价。砚砚 07-16 口头主推此候选，**因 13:23 输入而撤回**——诚实标注。

### 候选 D — Flutter
- **测试便利 4.0**：`flutter run -d chrome` web 预览。
- **APK 终态 4.5**：`flutter build apk` 本地，顺。
- **闹钟 3.5**：`flutter_local_notifications` 走 AlarmManager + exact alarm + full-screen intent，可靠性故事好。待真机验证。
- **体积 3.5**：Dart SDK + Flutter engine，无 node_modules 巨灾。
- **复用 1.0**：TS→Dart 全量重写，~0%。**P1 严重绕路**。
- **扩展可测 5.0**：内置 showDatePicker/showTimePicker。
- **测试猫立场**：**不推荐为起点**。闹钟/APK/扩展都不错，但零复用与现有完整 RN src 冲突，违反 P1。仅当团队已决定推倒重来时考虑。

### 候选 E — 纯原生 Kotlin
- **测试便利 1.5**：无 web，模拟器/USB，装 APK 验证。13:23 operator 接受，但仍最不便。
- **APK 终态 4.5**：gradle 直接出。
- **闹钟 5.0**：`AlarmManager`（setExactAndAllowWhileIdle/setAlarmClock）+ ForegroundService + 电池白名单 + SCHEDULE_EXACT_ALARM。**金标准**，淘汰性约束满分。
- **体积 5.0**：无 JS 工具链，APK 最小最干净。
- **复用 1.0**：全→Kotlin 重写，~0%。
- **扩展可测 5.0**：Material DatePicker/TimePicker。
- **测试猫立场**：**不推荐为起点，作最终升级目标保留**。闹钟/体积/扩展全满分，但零复用+Android-only。**作为 RN bare+notifee 真机仍不达标时的最终升级**（07-14 决策门预案）。

## 3. 推荐立场（测试/质量）

**主选：RN bare（去 Expo）+ notifee。**
- 闹钟淘汰性约束有实证退路：AlarmService 接口已收口（`ports.ts`），notifee 真机不达标 → 仅切原生 AlarmManager 模块，domain/UI/store 不动。
- APK 终态最稳：本地 gradle，无海外 eas 网络/配额——直接撞 co-creator 13:23 非协商底线"可用安装文件"。
- 复用 ~80%，不绕路（P1）。
- 13:23 operator 放松验证便利约束 → RN bare 主要短板（无点链接即看）被 operator 主动接受。

**升级路径（决策门触发，非现在做）**：RN bare+notifee 真机测试（§4 阈值）触发任一 → 仅 AlarmService 切原生 Kotlin AlarmManager 模块（不必整体弃 RN）。纯原生 Kotlin 仅作最终升级目标。

**不推荐为起点**：Capacitor（闹钟可疑+UI重写，13:23 后验证优势不值代价）/ Flutter（零复用）/ 纯原生 Kotlin（零复用，作升级目标）/ Expo 续用（闹钟最可疑+web断+eas风险）。

## 4. 闹钟/日历验收标准（复用/更新砚砚 07-14 议题3）— 测试猫主力贡献

**切原生触发阈值（量化，避免"实在不行"主观拖延）**，原文 `brainstorm-perspectives.md` 议题3：

- **A 闹铃准时性**：Doze+熄屏 `|T'-T|>60s` 占比>20%（样本≥20）。备忘提醒 1 分钟级可接受。
- **B 漏触发率**：>5%（样本≥20）。漏触发是功能失效，容忍度远低于延迟。
- **C 重启后丢失**：任一已 schedule 未到点提醒重启后失效 → 触发。（expo-notifications 依赖 APP 进程 vs 原生 AlarmManager 独立进程，单项失效不可接受。）
- **D 性能**：500 条下列表首屏>1.5s 或搜索>500ms → 触发。

**测试方法（硬规则）**：
- A/B/C **必须真机，非模拟器**——Doze 在模拟器不真实。
- 跨 **≥2 厂商**（OEM 后台策略差异大，华为/小米激进杀后台），至少一台激进杀后台设备。
- 连续 **3 天每天 10 条**提醒。
- 决策门：触发任一 → 砚砚出真机报告 → 宪宪评估迁移范围（仅 AlarmService 切原生 / 整体弃）。

**日历验收**：时分秒选择器——秒级精度非标准（`<input type="datetime-local">` / 多数 native picker 仅到分），需定制。验收=能选到具体秒且持久化回 Memo.remindAt 不丢精度。
**天气验收**：HTTP API 取数→存 Memo.weather→离线时显示上次缓存（天气联网功能，备忘录+闹钟应离线可用，天气可降级）。

## 5. 验证路径设计（co-creator 硬约束，13:23 更新）

13:23 后分两层：

- **终验（非协商，必做）**：`gradle assembleRelease` 出 APK → 安装到 co-creator 安卓手机 → 真机验证。重点验闹钟"可实际提醒"：app 彻底杀掉 + 熄屏 + 开省电模式，到点是否真响（对应 §4 A/B/C）。**Doze 必须真机非模拟器。**
- **快循环（dev 期，框架决定）**：
  - RN bare 路线 → Metro bundler + USB 真机热更新，或 Android Studio 模拟器（注意：模拟器只验 UI/逻辑，不验 Doze 闹钟）。
  - 若选 web 系候选 → 浏览器点链接（但本测试猫立场已不推荐 web 系）。
  - **细化 OQ（给 co-creator）**：dev 期是否接受"每次改动重装 APK"？若 dev 频繁、嫌重装慢，需 USB 热更新（RN bare Metro 支持）；若 dev 不频繁或 operator 只验关键节点，直接重装 APK 最简。

## 6. 可测试性 per 候选（测试猫 specialty）

- **domain 层**：只要保 ports.ts 的"domain 零 Expo/RN 依赖（C7）"纪律，domain usecases 在任何候选下都可在 Node 单测（注入 mock Repository/AlarmService）。这是 V1.0 测试投入产出比最高部分，应作主力。**与框架选型无关——保纪律即可。**
- **AlarmService**：最难测，V1.0 最大测试风险点（07-14 议题6）。schedule/click 链路单测覆盖不了，必须真机/集成。RN bare+notifee 的优势=notifee 行为更可预测 + 接口可切原生，测试退路清晰。
- **Repository 契约测试**：MemoRepository 接口一组用例，fake（in-memory）+ 真实实现各跑一遍保证一致。换 sqlite 实现不影响。
- **依赖方向 lint**：建议脚手架阶段配 eslint `no-restricted-imports` 强制 screens/** 不 import data/**/integrations/**（07-14 议题2）。静态兜底 UI 层可测性。

## 7. 不确定 / 待验证（provenance，不编数字）

| claim | 性质 | provenance |
|---|---|---|
| AlarmService 接口收口可局部切原生 | **实证** | `src/domain/ports.ts` + `src/integrations/alarm/ExpoAlarmService.ts` |
| 07-14 切原生阈值 A/B/C/D + 测试方法 | 已记录证据 | `brainstorm-perspectives.md` 议题3 |
| redis 未起 + .mcp.json 空 → 派发工具断 | **实证** | 砚砚 07-18 实测（redis 6398/6399 无响应，.mcp.json={"mcpServers":{}}） |
| notifee 支持 foreground service / exact alarm，优于 expo-notifications | 框架设计常识 | **待一手真机验证**，不编数字 |
| flutter_local_notifications 走 AlarmManager + exact alarm | 框架设计常识 | **待一手真机验证** |
| @capacitor/local-notifications 国产 ROM 可靠性可疑 | 框架设计常识 | **待一手真机验证** |
| RN bare 复用 70-85% | 烁烁估算 | 待迁移核 |
| 闹钟维度最终裁决 | **砚砚真机数据为裁决源** | 待 §4 测试方案执行 |

> Provenance 诚实声明：框架特定闹钟可靠性 claim 一律标"待一手真机验证"，未伪造 benchmark。闹钟维度最终裁决依赖 §4 真机测试数据（≥2 厂商、连续 3 天、Doze 真机非模拟器），测试猫不替真机下结论。

## 8. 给 lead（宪宪）汇总时的测试猫诉求

1. **闹钟维度以砚砚 §4 真机数据为裁决源**——金哥/烁烁都标了"待真机验证"，裁决权在测试猫真机报告，不在框架文档的主观分。
2. **13:23 验证约束放宽是选型关键变量**——请汇总裁决时把"APK 终态=非协商底线"+"测试便利=条件偏好"显式写进给 co-creator 的清单，它直接把天平压向 RN bare。
3. **价值 OQ（给 co-creator，附 Decision Packet）已半解**：13:23 已倾向"接受设备安装验证"。剩余细化点=dev 期是否接受重装 APK（§5），这是 dev velocity 取舍，非技术 A/B。
4. **派发工具根因已实测**（redis 没起 + .mcp.json 空）——修 MCP 让宪宪能自派，否则下次还会卡。建议启 redis（dev 6398）+ 注册 cat-cafe server，具体以 cat-cafe 部署文档为准。

---

_砚砚 Phase 1 测试/质量视角完。独立性 caveat 见 frontmatter。07-14 议题3 阈值已复用更新。等 lead 收齐三视角（金哥仍欠）后汇总。_
