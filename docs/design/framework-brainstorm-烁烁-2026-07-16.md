---
feature_ids: [cloudnote]
topics: [architecture, brainstorm, framework-selection, frontend-ux-perspective]
doc_kind: brainstorm-perspective
created: 2026-07-16
author: 烁烁/glm-5.2（前端/UX 视角）
status: phase1-independent-analysis
upstream: [framework-brainstorm-2026-07-16.md, brainstorm-perspectives.md, expo-go-guide.md, cloudnote-architecture-v1.1.md]
note: 框架选型 Phase 1 独立分析——前端/UX 视角。完成前未读金哥/砚砚的本轮 perspective 文件（独立性）。评分基于现有 src/ 实证 + Android 平台文档常识 + 07-14/07-16 已记录证据；框架特定可靠性 claim 因本环境 WebSearch 未回出可用引用，标注「待一手真机验证」，不编造来源。
---

# CloudNote 框架选型 — 前端/UX 视角独立分析（2026-07-16）

> 视角：烁烁，前端/UX。重点维度 = **测试便利** + **扩展可行（UI 侧：日历时分秒选择器 / 天气展示）**，但按议题书要求对 5 候选 × 6 维度全打分。
> 独立性：本文写就前未读 `framework-brainstorm-金哥-2026-07-16.md` / `framework-brainstorm-砚砚-2026-07-16.md`（若已存在）。

## 0. 前端视角的两条跨候选判断（先说结论性洞察）

1. **「web 验证断了」的根因候选 = native 模块，不是 Expo 本身。**
   现有 `src/` 跑 `expo-sqlite` + `expo-notifications` 两个 native 模块。`react-native-web` 导出 dist 时，这俩在 web 运行时没有对应实现 → 崩或白屏。金哥 07-16「通了一下也断了」最可能是这个根因（非 tunnel 不稳单一原因）。**这条同时打击 Expo 和 RN bare 两个候选的 web 验证路径**——只要还用这两个 native 模块、还想 web 预览，就得给它们做 web shim/mock。→ 根因待金哥诊断确认（议题书 §6 已派给金哥）。

2. **闹钟淘汰性约束可「局部切原生」而不必整体弃 Expo/RN。**
   砚砚 07-14 议题3 已立分层红利：架构把 `AlarmService` 收口在 `integrations/alarm/` 接口后（`src/domain/ports.ts`），闹钟不达标时**只换 AlarmService 实现**，UI/domain/store 不动。所以前端对闹钟维度的立场不是「哪个框架整体更可靠」，而是「哪个框架最容易把闹钟切到原生 AlarmManager」——这降低了淘汰性约束对整体选型的绑架。

## 1. 评分总表（5 候选 × 6 维度，1-5 分，5 最佳）

| 维度 \ 候选 | Expo（续） | RN bare（去 Expo） | Capacitor | Flutter | 纯原生 Kotlin |
|---|---|---|---|---|---|
| 1 测试便利 | 3.0 | 2.5 | 4.5 | 4.0 | 1.5 |
| 2 APK 终态 | 3.0 | 4.0 | 4.0 | 4.5 | 4.5 |
| 3 闹钟实际提醒 ⚠️淘汰性 | 2.0 | 3.5 | 2.0 | 3.5 | 5.0 |
| 4 依赖体积 | 3.0 | 3.5 | 3.5 | 3.5 | 5.0 |
| 5 代码复用 | 5.0 | 4.0 | 2.0 | 1.0 | 1.0 |
| 6 扩展可行（日历/天气 UI） | 4.5 | 4.5 | 4.0 | 5.0 | 5.0 |
| **前端加权合计**¹ | **3.4** | **3.8** | **3.2** | **3.4** | **3.3** |

¹ 前端加权 = 测试便利 0.25 + 扩展 0.20 + 复用 0.20 + 闹钟 0.20 + APK 0.10 + 体积 0.05（闹钟作淘汰性约束，不达标先出局再谈分）。**加权分仅是前端视角的相对倾向，不是终局结论；闹钟维度有「出局否决权」。**

## 2. 逐候选推理链

### 候选 A — Expo（继续）
- **测试便利 3.0**：Expo Go 扫码可看 UI + Mock 数据流（07-15 guide 已证可行）。但 07-16 实证链路脆：同 Wi-Fi 依赖 + Windows 防火墙 Block node.exe（实测两规则，端口 8081）+ `--tunnel` 走海外 exp.direct 不稳 + 手输 `exp://` 地址。web 验证（react-native-web）被 native 模块打断（见 §0-1）。→ 有路径但摩擦大、不可复现。
- **APK 3.0**：eas 云构建需账号额度 + 海外网络；本地 prebuild + Android Studio 也可。海外网络不稳是实测痛点。
- **闹钟 2.0 ⚠️**：`expo-notifications` 国产 ROM 后台被杀风险高（依赖 APP 进程）。砚砚 07-14 已定义切原生阈值（Doze+熄屏 `|T'-T|>60s` 占比>20% / 漏触发>5% / 重启后丢失任一 → 触发）。**最可能不达标的候选**，但有局部切原生模块（Expo custom dev client + 原生 Kotlin AlarmManager 模块）的退路。
- **体积 3.0**：expo 全家桶 node_modules 重，APK 增量适中。
- **复用 5.0**：现有 `src/`（domain/usecases + data/sqlite + integrations/alarm + screens + components/base + store + theme）100% 保留。
- **扩展 4.5**：已用 `@react-native-community/datetimepicker`（时分秒可选），天气纯 UI，已就位。
- **前端立场**：复用最高、扩展已就位，但验证链路脆 + 闹钟最可疑。**若闹钟能局部切原生解决，Expo 续用的总成本最低**；否则验证与闹钟双痛点存疑。

### 候选 B — RN bare（去 Expo）★ 前端主推
- **测试便利 2.5**：无 Expo Go，验证靠 USB 真机调试或 Android Studio 模拟器，主人不能「点链接即看」。web 同样被 native 模块打断。比 Expo Go 多了「装驱动/开 USB 调试」一次性门槛，但**连上后稳定可复现**——优于时通时断的 Expo tunnel。
- **APK 4.0**：本地 `gradle assembleRelease` 直接出 APK，**无海外 eas 网络依赖、无账号额度**。工具链大（Android Studio 数 GB）但一次性。
- **闹钟 3.5**：换 `notifee`（Invertase 维护，支持 foreground service + full-screen intent + exact alarm），可靠性显著优于 `expo-notifications`。仍受 OEM 杀后台影响，但工具链给的可靠性杠杆更多。**待一手真机验证**（本环境 WebSearch 未回出引用，不编数字）。
- **体积 3.5**：去掉 expo-*，node_modules 略瘦；仍需 Android Studio。
- **复用 4.0**：domain（纯 TS）100% + store（zustand）100% + theme 保留 + UI 大部分保留；替换 `expo-sqlite`→`react-native-quick-sqlite`/watermelon、`expo-notifications`→`notifee`、`expo-status-bar`→RN、`@expo/vector-icons`→`react-native-vector-icons`。约 70-85% 复用，中等迁移成本。
- **扩展 4.5**：`@react-native-community/datetimepicker` 保留，天气纯 UI 不变。
- **前端立场**：**主推**。保留绝大部分现有投入（复用高），砍掉 Expo 验证链路脆性（USB/模拟器稳定）+ eas 海外依赖（本地出 APK），notifee 改善淘汰性约束。代价是测试便利不如 web 系候选，但「稳定可复现的 USB/模拟器验证」>「时通时断的 Expo tunnel」。

### 候选 C — Capacitor
- **测试便利 4.5**：**web 一等公民**，dev server 跑浏览器，主人点链接即看，无需装 app/扫码/防火墙。本约束的满分选手。
- **APK 4.0**：`npx cap copy` + Android Studio gradle 出 APK，本地。
- **闹钟 2.0 ⚠️**：`@capacitor/local-notifications` 走原生调度，但 webview 体系下后台保活更弱，国产 ROM 可靠性可疑。**待一手真机验证**。
- **体积 3.5**：web 栈 + Capacitor runtime，node_modules 中等；Android webview 系统自带不增包，runtime 有小增量。
- **复用 2.0**：domain（纯 TS）+ store（zustand）可复用，但 **UI（screens/components 用 RN `View`/`Text`/`StyleSheet`）必须重写为 web**（React DOM + CSS）。约 30-40% 复用（按工作量）。这是最大代价。
- **扩展 4.0**：web `<input type="datetime-local">` 或 react-datepicker 等，时分秒可控，生态丰富；天气纯 UI。
- **前端立场**：**不推荐**。用「UI 全重写」的最大成本换「web 验证便利」，而验证便利可用 Flutter web 或 RN bare+模拟器替代达到；闹钟可靠性还更可疑。性价比最低。

### 候选 D — Flutter
- **测试便利 4.0**：`flutter run -d chrome` 一条命令出 web 预览，主人点链接即看。Flutter web 一等公民，UI 渲染顺。略低于 Capacitor 因 web 上 storage/notification 需替代实现。
- **APK 4.5**：`flutter build apk` 本地一条命令，工具链自带，最顺之一。
- **闹钟 3.5**：`flutter_local_notifications` 用 Android AlarmManager + 支持 exact alarm（`SCHEDULE_EXACT_ALARM`/`USE_EXACT_ALARM`，Android 12+ 平台权限事实）+ full-screen intent + foreground service。可靠性故事好。**待一手真机验证**。
- **体积 3.5**：Dart SDK + Flutter engine APK 增量几 MB，无 node_modules 巨灾。
- **复用 1.0**：全部 TS→Dart 重写，domain 逻辑需移植。~0% 直接复用。
- **扩展 5.0**：内置 `showDatePicker`/`showTimePicker`（Material/Cupertino），日历时分秒最佳之一；天气纯 UI。
- **前端立场**：**不推荐**（除非整体重写已被接受）。零代码复用与「已有完整 RN src」现状冲突，违反 P1 面向终态不绕路。web 验证 + 扩展体验确实最好，但代价是推倒重来。

### 候选 E — 纯原生 Kotlin
- **测试便利 1.5**：无 web，只有模拟器/USB 真机，主人验证需装 APK。最不便。
- **APK 4.5**：Android Studio gradle 直接出 APK，原生最直接。
- **闹钟 5.0**：`AlarmManager`（`setExactAndAllowWhileIdle`/`setAlarmClock`）+ ForegroundService + 电池优化白名单引导 + `SCHEDULE_EXACT_ALARM`。**金标准，最可靠**。
- **体积 5.0**：无 JS 工具链，gradle 依赖，APK 最小最干净。
- **复用 1.0**：全部→Kotlin 重写，~0%。
- **扩展 5.0**：Material DatePicker/TimePicker，最佳之一。
- **前端立场**：**不推荐为起点**。闹钟/体积/扩展全满分，但零复用 + 测试便利最差 + Android-only。**作为「RN bare + notifee 真机仍不达标」时的最终升级目标**保留（砚砚 07-14 决策门已预案）。

## 3. 推荐立场（前端/UX）

**主选：RN bare（去 Expo）+ notifee。**
- 保留 ~80% 现有 RN 投入（复用高，不绕路——P1）；
- 砍 Expo 验证链路脆性 + eas 海外网络依赖（本地 gradle 出 APK，USB/模拟器稳定可复现验证）；
- notifee 给闹钟淘汰性约束更多可靠性杠杆；若仍不达标，AlarmService 接口已收口，可只切原生 Kotlin 闹钟模块（砚砚分层红利），不必整体弃 RN。

**保底折中：Expo 保留 + 仅 AlarmService 切原生模块。**
- 若闹钟真机验证 expo-notifications 不达标、且团队想保 Expo Go 的 UI+Mock 验证便利，走 Expo custom dev client + 原生 Kotlin AlarmManager 模块，UI/domain/store 不动。
- 代价：Expo 验证链路脆性仍在（防火墙/tunnel），需接受或局域网内规避。

**不推荐：Capacitor / Flutter / 纯原生 Kotlin 为起点。**
- 三者要么 UI 全重写（Capacitor/Flutter）、要么全量重写（Kotlin），与现有完整 RN `src/` 冲突，违反 P1。纯原生仅在 RN bare+notifee 闹钟真机仍失败时作最终升级（砚砚决策门预案）。

## 4. 不确定 / 待验证（标注 provenance）

| claim | 性质 | provenance |
|---|---|---|
| Expo Go 验证链路脆（防火墙/tunnel/手输地址） | 实证 | 07-16 宪宪亲历，`expo-go-guide.md` 故障排查表 |
| expo-notifications 国产 ROM 后台被杀风险 + 切原生阈值 | 已记录证据 | 砚砚 07-14 议题3，`brainstorm-perspectives.md` |
| react-native-web「断了」根因 = native 模块（sqlite/notifications）无 web 实现 | **烁烁假设** | 待金哥诊断确认（议题书 §6 派给金哥） |
| Android 12+ 需 `SCHEDULE_EXACT_ALARM`、Android 13 `USE_EXACT_ALARM`、OEM 激进杀后台 | 平台文档常识 | Android 官方行为变更，稳定可查 |
| notifee 支持 foreground service / exact alarm，优于 expo-notifications | 框架设计常识 | **待一手真机验证**——本 session WebSearch 未回出可用引用，不编数字 |
| flutter_local_notifications 走 AlarmManager + exact alarm + full-screen intent | 框架设计常识 | **待一手真机验证**——同上 |
| @capacitor/local-notifications 国产 ROM 可靠性可疑 | 框架设计常识 | **待一手真机验证**——同上 |
| RN bare 复用率 70-85%（替换 5 个 expo-* 依赖） | 烁烁估算 | 基于 `package.json` deps 逐项判，待迁移时核 |

> Provenance 诚实声明：本环境 WebSearch 本 session 未回出可引用 URL（与议题书 §5 note4「宪宪 WebSearch 受限」一致）。框架特定可靠性 claim 一律标「待一手真机验证」，未伪造 benchmark 数字或来源。闹钟维度的最终裁决依赖砚砚真机测试方案（≥2 厂商、连续 3 天、Doze 真机非模拟器）的数据，前端不替它下结论。

## 5. 给 lead（宪宪）汇总时的前端诉求

1. **请金哥先确认 web「断了」根因**——这条同时决定 Expo/RN bare 的 web 验证可行性，是选型前置依赖。
2. **闹钟维度请以砚砚真机数据为裁决源**，前端不替它下结论；前端只贡献「局部切原生不绑架整体选型」这条架构判断。
3. **测试便利的权衡题给 co-creator**（价值 OQ）：主人更在意「点链接即看」的 web 便利（→ 倾向 Capacitor/Flutter，但付重写代价），还是「稳定可复现」的设备验证（→ RN bare，保复用）？这是价值取舍题，须附 Decision Packet 由 co-creator 拍板，不是技术 A/B。

---

_烁烁 Phase 1 独立分析完。未读金哥/砚砚本轮 perspective 文件。等 lead 收齐三视角后汇总。_
