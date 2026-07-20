---
feature_ids: [cloudnote]
topics: [architecture, brainstorm, framework-selection, synthesis, decision-packet]
doc_kind: brainstorm-synthesis-final
created: 2026-07-20
author: 宪宪/glm-5.2（主持/lead）
status: final-3of3-pending-operator-decision
upstream: [framework-brainstorm-synthesis-2026-07-18.md, framework-brainstorm-烁烁-2026-07-16.md, framework-brainstorm-砚砚-2026-07-16.md, framework-brainstorm-金哥-2026-07-16.md]
note: lead 最终汇总。三视角齐（金哥 07-18 21:42 交付 commit 84c7128）。金哥 dissent 2/3 共识（主推 Expo+eas 非 RN bare），分歧不抹平。web 断根因金哥坐实=native-only 模块。给 co-creator 的 Decision Packet（eas 账号）pending 拍板。拍板后进 Mode C 沉淀 ADR-001。
---

# CloudNote 框架选型 Phase 1 — Lead 最终汇总（3/3，2026-07-20）

## 0. 状态（vs interim 07-18）

- 金哥 07-18 21:42 交付（commit 84c7128），**三视角齐**。
- 金哥 **dissent** 2/3 共识：主推 Expo+eas（非 RN bare）。
- web 断根因金哥坐实 = native-only 模块结构性问题（expo-sqlite/expo-notifications 无 web 实现）。
- co-creator 07-20 11:04 转达金哥交球，要求"收齐三视角列清单给主人拍板 eas 账号"。

## 1. 三视角主推

| 猫 | 主推 | 核心理由 |
|---|---|---|
| 烁烁（前端/UX）| RN bare + notifee | 复用 ~80% + 砍 Expo 验证脆性 + eas 海外依赖 |
| 砚砚（测试/质量）| RN bare + notifee | 本地 gradle 出 APK 最稳撞 13:23 底线 + 闹钟退路可验证 |
| 金哥（后端/实现）| Expo 继续 + eas 云构建 + 闹钟分阶段切原生 | **本机工具链全空（实测）→ eas 唯一零本地依赖出 APK** |

## 2. 共识（3/3 一致）

1. **闹钟 port 局部切原生**（`src/domain/ports.ts` 实证 AlarmService 收口），不绑架整体选型。
2. **web 断根因 = native-only 模块**（金哥坐实烁烁假设），web 非本 app 可行验证路径 → 印证 co-creator"直接打包 APK 装"决策。
3. **不推荐 Capacitor / Flutter / 纯原生 Kotlin 为起点**（UI 全重写 / 零复用，P1 绕路）。
4. **纯原生 Kotlin 作"最终升级目标"保留**（RN bare+notifee 真机不达标时仅切 AlarmService）。
5. **闹钟维度待真机验证**，砚砚 §4 阈值 A/B/C/D 为裁决源（≥2 厂商、连续 3 天、Doze 真机非模拟器）。

## 3. 分歧（核心，不抹平）

**框架主推 2:1 分裂**，本质是 **APK 终态维度判断相反**：

| | 金哥（1/3）| 砚烁（2/3）|
|---|---|---|
| eas 云构建 | 零本地工具链，对齐"依赖少"（APK 维度 Expo 5 分）| 海外网络+账号额度不稳，撞 APK 底线风险（Expo 2.5 分）|
| 本地 gradle | 要装 Android SDK 数 GB，触发"依赖太多" | 无海外网络依赖，最稳撞底线（RN bare 4.5 分）|

**两方都成立**：金哥对（本机工具链真空 + "依赖少"对齐），砚烁对（eas 海外网络风险真实，exp.direct 实测"通了一下断了"）。**这是价值取舍，非技术 A/B** —— 必须由 co-creator 拍板。

## 4. lead 推荐

**路线 A：Expo 继续 + eas 云构建 + 闹钟分阶段切原生**（金哥方案）

理由：
1. co-creator"依赖少"是明确首要诉求 → eas 零本地工具链最对齐（金哥决定性证据）。
2. 代码 100% 复用，最快出 APK。
3. 闹钟 port 局部切原生解决硬要求（架构红利已实证）。
4. eas 账号免费，先试成本极低。

**fallback B**：若 eas 海外网络构建实测不稳（构建失败/下载超时），回退 RN bare + 本地 Android Studio（装数 GB，一次性）。

**诚实声明**：2/3 猫（砚烁）担心 eas 海外网络，此风险真实。lead 推荐 A 是因"依赖少"优先 + 先试成本极低 + fallback 可行，非否定砚烁担忧。

## 5. Decision Packet（给 co-creator 拍板）

### DP：APK 出包路径 + 框架（价值取舍）

- **A）Expo + eas 云构建**（lead 推荐）：零本地工具链（对齐"依赖少"），需 Expo 账号 + 海外网络。闹钟 expo-notifications 先用，不达标 port 切原生。代码 100% 复用。
- **B）RN bare + 本地 gradle**：无海外网络最稳，notifee 闹钟更可靠。代价：装 Android SDK 数 GB（"依赖太多"）。复用 ~80%。

**co-creator 拍板**。co-creator 07-20 提"eas 账号"= 倾向 A，确认即可。

### DP-2（dev 期验证循环，砚砚 §5）
13:23 已半解（接受设备安装验证）。剩余：dev 期是否接受"每次改动重装 APK"？重装最简（几十秒）/ USB 热更新（一次性配驱动，秒级，高频迭代才值）。

### DP-3（已半解，确认即可）
闹钟阈值 A/B/C/D（砚砚 §4）：Doze+熄屏 `|T'-T|>60s` 占比>20% / 漏触发>5% / 重启后丢失任一 → 触发切原生。co-creator 确认即可。

## 6. 实现路径（里程碑，A 路线）

1. **M1 出可装 APK**：`di.ts` 切真实实现（ExpoMemoRepository + ExpoAlarmService，注释说仅改两行）+ `eas build -p android --profile preview` 云构建 → co-creator 安卓装机验 UI/CRUD。闹钟先 expo-notifications。
2. **M2 闹钟真机验证**：co-creator 真机跑砚砚阈值 A/B/C。达标→收工；不达标→进 M3。
3. **M3 闹钟切原生（条件触发）**：ExpoAlarmService → 原生 AlarmManager 模块（notifee 或自写 Expo config-plugin，含 BOOT_COMPLETED + 前台服务 + SCHEDULE_EXACT_ALARM），eas 重建。port 不变，UI/domain 不动。
4. **M4 日历/天气扩展**：填 CalendarService/WeatherService port 骨架，框架无关。

## 7. 验证方案（砚砚 §5）

- **终验（非协商，必做）**：APK 装真机 → 杀 app + 熄屏 + 省电 → 到点真响（验 A/B/C）。Doze 真机非模拟器。
- **dev 期**：重装 APK（最简）或 USB 热更新（RN bare Metro 支持，高频迭代才值）。

## 8. Next

1. **co-creator 拍 DP**（A eas / B 本地）+ DP-2 + 确认 DP-3。
2. 若 A：co-creator 注册 Expo 账号 → 金哥 `eas build` 出 APK → 装机验。
3. **Mode C 沉淀**（拍板后）：ADR-001 技术栈决策 + public-lessons（"预设框架跳过讨论"教训）+ 验证路径写入架构设计。
4. （可选，co-creator 决）修 cat-cafe MCP（redis + `claude mcp add`）让宪宪能自派，解"派发靠 co-creator 手动 @"死循环。

## 9. 收敛检查（Mode C 待填，拍板后完成）

1. 否决理由 → ADR？[待拍板后补 ADR-001：否决 Capacitor/Flutter/纯原生为起点 + 否决未被选的框架]
2. 踩坑教训 → public-lessons？[有 → 待追加：技术栈选型不可预设前提、须进头脑风暴议题 + 验证路径须作为架构设计一部分]
3. 操作规则 → 指引文件？[有 → 待更新 CLAUDE.md/AGENTS.md：框架选型决策必走决策漏斗 + ADR 强制]

---

_宪宪 Phase 1 lead 最终汇总完（3/3）。金哥 dissent 不抹平，lead 推荐 A（Expo+eas）带 fallback B。等 co-creator 拍 DP。_
