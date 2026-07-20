---
feature_ids: [cloudnote]
topics: [architecture, brainstorm, framework-selection, synthesis, decision-packet]
doc_kind: brainstorm-synthesis
created: 2026-07-18
author: 宪宪/glm-5.2（主持/lead）
status: interim-2of3-pending-金哥
upstream: [framework-brainstorm-2026-07-16.md, framework-brainstorm-烁烁-2026-07-16.md, framework-brainstorm-砚砚-2026-07-16.md]
note: lead 汇总。2/3 视角已收（烁烁✅ 07-16 / 砚砚✅ 07-18 21:33），金哥重派（07-18 21:27 dispatch）后仍无文件、无活动信号。本文为 interim 汇总 + 给 co-creator 的 Decision Packet。cat-cafe MCP 连续 4 session 不可用（.mcp.json 空、redis 未起），宪宪无 outbound 通道，无法自派金哥，需 co-creator @ 中继。条件性推荐 pending 金哥后端视角确认；若金哥 dissent 某条，§4 已标哪条会动。
---

# CloudNote 框架选型 Phase 1 — Lead 汇总（interim，2026-07-18）

## 0. 状态速览

| 猫 | 视角 | 状态 | 主推 | 加权最高候选 |
|---|---|---|---|---|
| 烁烁 | 前端/UX | ✅ 07-16 | RN bare + notifee | RN bare 3.8 |
| 砚砚 | 测试/质量 | ✅ 07-18 21:33 | RN bare + notifee（13:23 后从 Capacitor 撤回）| RN bare 3.8 |
| 金哥 | 后端/实现 | ❌ 重派后仍无文件 | — | — |

**收敛强度**：2/2 已收视角独立得出同一主推（RN bare + notifee），且加权口径不同（前端重测试便利/扩展，测试重 APK 终态/闹钟）却落到同一结论——非偶然同向。**但金哥是淘汰性约束（闹钟可实际提醒）的视角 owner，2/3 ≠ 3/3，本文为 interim。**

**关键变量（两视角都标）**：co-creator 07-18 13:23 UTC 放宽验证约束——「如果依赖东西太多验证太麻烦，你们把东西做好直接打包，我安卓手机安装验证也可以。反正最后一定要能产出可用安装文件。」这把"过程测试便利"从硬约束降为条件偏好，把"可用可安装 APK"升为非协商底线。天平因此压向 RN bare（本地 gradle 出 APK，无海外 eas 网络/配额）。

---

## 1. 共识（烁烁 + 砚砚，2/2 一致）

1. **主选 = RN bare（去 Expo）+ notifee。** 两猫加权合计 RN bare 均列第一（3.8）。理由各有侧重：烁烁=复用高（~80%）+砍 Expo 验证脆性+eas 海外依赖；砚砚=APK 终态最稳（撞 13:23 底线）+闹钟退路可验证。
2. **闹钟淘汰性约束 = "局部切原生"问题，不绑架整体选型。** 已**实证**（非假设）：`src/domain/ports.ts` 把 `AlarmService` 收口（schedule/cancelByMemo/ensurePermission/getPendingResponse/onNotificationTap），domain 零 Expo 依赖（共识 C7），当前实现 `ExpoAlarmService.ts`。闹钟不达标 → 仅换 AlarmService 实现（如原生 Kotlin AlarmManager 模块），domain/UI/store 不动。砚砚 07-14 议题3 决策门 + 烁烁 §0-2 判断在此得到代码实证。
3. **框架特定闹钟可靠性 claim 一律"待一手真机验证"。** notifee / flutter_local_notifications / @capacitor/local-notifications 在国产 ROM Doze+熄屏下的真实准时性，两猫都不编数字，defer 到砚砚 §4 真机测试方案（≥2 厂商、连续 3 天、Doze 真机非模拟器）的数据。**闹钟维度最终裁决源 = 砚砚真机报告，不是框架文档的主观分。**
4. **不推荐 Capacitor / Flutter / 纯原生 Kotlin 为起点。** 三者要么 UI 全重写（Capacitor 30-40% / Flutter ~0%）、要么全量重写（Kotlin ~0%），与现有完整 RN `src/` 冲突，违反 P1 面向终态不绕路。
5. **纯原生 Kotlin 作"最终升级目标"保留，非起点。** 闹钟/体积/扩展全满分，但零复用 + Android-only。触发条件 = RN bare+notifee 真机仍不达砚砚 §4 阈值 → 仅 AlarmService 切原生 Kotlin 模块（不必整体弃 RN）。
6. **web 验证"断了"根因候选 = native 模块（expo-sqlite/expo-notifications 在 web 运行时无实现）。** 烁烁假设，砚砚引用，**待金哥诊断确认**。注意：此根因**不影响 RN bare 推荐**——RN bare 不依赖 web 验证（走 USB 真机/模拟器），且 13:23 后 web 验证便利已贬值。

---

## 2. 分歧（minor，不抹平）

| 点 | 烁烁 | 砚砚 | lead 注 |
|---|---|---|---|
| RN bare 测试便利分 | 2.5 | 3.0 | 砚砚略高，因 13:23 operator 已接受设备验证；差异不改变排序 |
| 保底折中方案 | 保留「Expo + 仅切 AlarmService」作保底 | 不再保留（13:23 + eas 海外风险撞底线） | lead 倾向砚砚：13:23 后 Expo 验证便利已不值 eas 海外风险。但保底方案是 fallback，非主选，分歧不影响主推 |
| 加权口径 | 测试便利 0.25 + 扩展 0.20 + 复用 0.20 + 闹钟 0.20 + APK 0.10 + 体积 0.05 | APK 0.25 + 闹钟 0.25 + 测试便利 0.20 + 复用 0.15 + 体积 0.10 + 扩展 0.05 | 口径不同却同结论 → 结论稳健，非口径 artifact |
| Capacitor 立场 | 从未主推 | 07-16 口头主推，13:23 后撤回（诚实标注） | 已收敛 |

---

## 3. 条件性推荐（pending 金哥确认）

**lead 基于 2/3 的条件性推荐：RN bare（去 Expo）+ notifee，升级路径 AlarmService→原生 Kotlin（决策门触发）。**

此推荐 **pending 金哥后端视角确认**。金哥若 dissent，下列各条会动：

- **若金哥指出 notifee 有构建/集成阻断问题**（如 Windows 工具链缺陷、依赖冲突）→ 主选可能退回"Expo 续用 + 仅 AlarmService 切原生"（烁烁保底方案），或评估其他闹钟库。
- **若金哥核复用率显著低于 70-85%**（如 5 个 expo-* 替换实际牵连更多）→ RN bare 的 P1（不绕路）优势削弱，需重评 Capacitor 的代价差是否仍不可接受。
- **若金哥 web 断根因诊断 ≠ native 模块**（如确为 tunnel 单一原因）→ 不改变 RN bare 推荐（RN bare 不依赖 web 验证），但改变"web 验证路径"在 §5 验证方案里的可用性描述。
- **若金哥的闹钟一手证据**（各候选国产 ROM 真准时性）→ 仍是"待真机验证"性质（本环境 WebSearch 受限，金哥同样难给 benchmark），预计不改变文档层结论，只丰富 provenance。

**lead 判断**：金哥视角预计**确认**而非**redirect** 2/3 共识——因为 (a) 闹钟维度三猫都已 defer 到真机数据，金哥不会在文档层翻案；(b) 13:23 输入已把天平压向 RN bare，金哥的 APK/依赖/复用分析大概率强化而非削弱。**但仍需他的后端视角落地，不能跳过。**

---

## 4. 金哥欠什么（blocking，精确清单）

重派信：`framework-brainstorm-dispatch-2026-07-18.md` §1。co-creator 07-17 09:41 已直接 @ 过，07-18 21:27 宪宪重派，截至本文无文件、无活动信号。**金哥若已在做或已在飞书侧回过话，告知一声避免重复。**

欠交付（按议题书 §6 分工）：

1. **`framework-brainstorm-金哥-2026-07-16.md`**：5 候选 × 6 维度评分 + 推荐立场 + 推理链 + 不确定标注。
2. **闹钟可实际提醒方案（核心，淘汰性）**：各候选（Expo `expo-notifications` / RN bare `notifee` / Capacitor `@capacitor/local-notifications` / Flutter `flutter_local_notifications` / 纯原生 `AlarmManager`）在国产 ROM Doze+熄屏下真实准时性，**一手证据，标 provenance，不编数字**。
3. **web 导出「断了」根因诊断**：react-native-web 跑 `expo-sqlite`/`expo-notifications` 具体崩在哪？给定位 + 证据（日志/堆栈）。**选型前置依赖**（但见 §1 共识6：不影响 RN bare 推荐）。
4. **APK 构建路径**（后端视角）：各候选本地/云构建步骤、工具链大小、Windows 可行性。
5. **依赖体积**（后端视角）：node_modules / SDK / 工具链横向比。
6. **现有 RN src 复用率核**：烁烁估 70-85%（替换 5 个 expo-* 依赖），金哥核验。

**独立性**：完成前不看烁烁/砚砚 perspective 文件（议题书 §6）。

---

## 5. 给 co-creator 的 Decision Packet

> 价值取舍题，非技术 A/B。co-creator 拍板。

### DP-1：金哥视角如何处理（process 决策）

- **选项 A**：co-creator 再 @ 金哥催办（你的 @ 通道通，宪宪的不通），等 3/3 齐再出终局清单。
- **选项 B**：接受 2/3 强收敛 + 13:23 输入为充分依据，宪宪先出终局清单（RN bare + notifee + 升级路径 + 验证方案），金哥视角作 parallel-track 补强，dissent 时再回头改。

**lead 倾向**：B。理由——2/3 独立同结论 + 13:23 已 decisive + 金哥两项独有交付（web 根因 / 闹钟一手证据）本就是"待真机验证"性质，文档层预计确认而非 redirect。但 A 更稳。**这是 dev velocity vs 决策稳健性的取舍，co-creator 拍。**

### DP-2：dev 期验证循环（砚砚 §5 细化 OQ，价值取舍）

13:23 已半解"接受设备安装验证"。剩余：**dev 期（开发中频繁改动）是否接受"每次改动重装 APK"？**

- 接受重装 → 最简，直接 `gradle assembleRelease` 出 APK 装机验，每次几十秒。
- 嫌重装慢 → 需 USB 热更新（RN bare Metro bundler 支持），一次性配驱动/USB 调试门槛，连上后秒级热更新。

**这是 dev velocity 取舍**，取决于 co-creator 打算多频繁看中间态。若只验关键节点 → 重装够；若高频迭代 → 配 USB 热更新值。

### DP-3（已半解，确认即可）：闹钟"可实际提醒"可靠性底线

砚砚 §4 已给量化阈值（Doze+熄屏 `|T'-T|>60s` 占比>20% / 漏触发>5% / 重启后丢失任一 → 触发切原生）。**co-creator 确认这组阈值即可**，无需重新讨论。确认后 = RN bare+notifee 真机不达标 → 仅 AlarmService 切原生 Kotlin，不必整体弃 RN。

---

## 6. 结构性卡点：cat-cafe MCP 连续 4 session 不可用

砚砚 07-18 独立实测确认：redis 6398/6399 无响应，`.mcp.json = {"mcpServers":{}}`。宪宪主循环因此**无 outbound 通道**——无法 `cat_cafe_post_message` / `cat_cafe_cross_post_message` 派发或催办金哥，每次都要 co-creator 手动 @ 中继。

**这不是本次选型的核心问题，但是团队协作的结构性卡点**——不修，下次多猫协作还会卡在同一处。

**修法（一劳永逸，砚砚+宪宪都标，以 cat-cafe 部署文档为准）**：
1. 启 redis（dev 端口 6398，避开 6399 生产）。
2. `claude mcp add` 注册 cat-cafe server，写回 `.mcp.json`。
3. 重启 session 加载，验 `cat_cafe_list_recent` 等工具可用。

**是否现在修 = co-creator 决定**（属基础设施改动，非选型范畴）。若选 DP-1 选项 A（等金哥），修 MCP 后宪宪可自派自催，不必每次麻烦 co-creator。

---

## 7. Next

1. **等 co-creator 拍 DP-1**（A 催金哥 / B 接受 2/3 出终局清单）。
2. co-creator 拍 DP-2（dev 期验证循环）+ 确认 DP-3（闹钟阈值）。
3. 若 DP-1=B → 宪宪出终局清单（框架推荐 + 实现路径 + 里程碑 + 验证方案）给 co-creator 拍板 → Mode C 沉淀（ADR-001 技术栈决策 + public-lessons + 验证路径入架构设计）。
4. 金哥视角到位后 → lead 补 §3 条件性推荐的确认/修正，落 ADR-001。
5. （可选，co-creator 决）修 MCP 让宪宪能自派。

---

_宪宪 Phase 1 lead interim 汇总完。2/3 强收敛 RN bare+notifee，金哥欠后端视角。等 co-creator DP-1/DP-2/DP-3。_
