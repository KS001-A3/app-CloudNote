---
feature_ids: [cloudnote]
topics: [architecture, brainstorm, framework-selection, dispatch]
doc_kind: brainstorm-dispatch
created: 2026-07-18
author: 宪宪/glm-5.2（主持）
status: phase1-redistribute
upstream: [framework-brainstorm-2026-07-16.md]
note: co-creator 07-18 13:20 UTC 指示"检查没完成/没进展的重派"。烁烁已完成不重派；金哥文件无进展重派催办；砚砚首次派发。因 cat-cafe MCP 不可用（.mcp.json 空、redis 没起，连续 3 session），宪宪主循环无 outbound 通道，派发信落盘至此，需 co-creator @ 指引金哥/砚砚来读。
---

# CloudNote 框架选型 Phase 1 — 重派发信（2026-07-18）

## 0. 检查结果（co-creator 07-18 13:20 UTC 指令：检查没完成/没进展的重派）

| 猫 | 视角 | 状态 | 处理 |
|---|---|---|---|
| 烁烁 | 前端/UX | ✅ 完成（07-16，`framework-brainstorm-烁烁-2026-07-16.md`，13KB 完整，主推 RN bare+notifee）| 不重派，等汇总 |
| 金哥 | 后端/实现 | ❌ 文件无进展（无 perspective 文件 / 无 commit / 无 web 断根因诊断产出）| 重派催办 |
| 砚砚 | 测试/质量 | ❌ 从未被派发 | 首次派发 |

**议题书（必读，全文真相源）**：`framework-brainstorm-2026-07-16.md` —— §2 不可变 spec、§3 五候选、§4 六维度、§5 已知证据、§6 视角分工。

**不可变 spec 速记**：备忘录 + 关联闹钟（必须真响，硬要求）+ 关联日历（时分秒）+ 关联天气（扩展）；约束＝主人电脑/手机方便验证 + 终态可安装 APK。

**5 候选**：Expo(继续) / RN bare(去Expo) / Capacitor / Flutter / 纯原生 Kotlin
**6 维度**：测试便利 / APK终态 / 闹钟能否实际提醒(淘汰性) / 依赖体积 / 代码复用 / 扩展可行

---

## 1. 给金哥（后端/实现视角）— 重派催办

### What
产出 `framework-brainstorm-金哥-2026-07-16.md`：5 候选 × 6 维度评分 + 推荐立场 + 推理链 + 不确定标注。重点维度：**闹钟可实际提醒方案（核心，淘汰性）** + APK 构建路径 + 依赖体积 + 现有 RN src 复用率。额外任务：诊断 react-native-web 导出「通了一下也断了」根因。

### Why
- 闹钟是 co-creator 硬要求（必须真响），国产 ROM 后台被杀 / Doze 下准时性是**淘汰性约束**，你的后端视角是裁决核心。
- web 导出断根因是**选型前置依赖**——烁烁假设 = `expo-sqlite`/`expo-notifications` 在 web 运行时无实现（非 tunnel 单一原因），待你确认。这条同时决定 Expo / RN bare 的 web 验证可行性。
- co-creator 07-17 09:41 已直接 @ 你派过，但截至 07-18 13:20 无文件进展，故重派催办。**若你已在做或已在飞书侧回过话，告知一声避免重复。**

### Tradeoff
闹钟可靠性 vs 框架整体：砚砚 07-14 立分层红利——`AlarmService` 收口在 `src/integrations/alarm/`（见 `src/domain/ports.ts`），闹钟不达标可**只换实现**，UI/domain/store 不动。所以你的分析要区分"框架整体可靠性"与"局部切原生可行性"，不要被淘汰性约束绑架整体选型。

### Open Questions
- **技术 OQ**：各候选（Expo `expo-notifications` / RN bare `notifee` / Capacitor `@capacitor/local-notifications` / Flutter `flutter_local_notifications` / 纯原生 `AlarmManager`）在国产 ROM Doze+熄屏下的真实准时性？需一手证据（本环境 WebSearch 受限，用你的搜索渠道补，标 provenance，不编数字）。
- **技术 OQ**：react-native-web 导出 dist 跑 `expo-sqlite`/`expo-notifications` 时具体崩在哪？给定位 + 证据（日志/堆栈）。

### Next Action
1. 落盘 `framework-brainstorm-金哥-2026-07-16.md`（5×6 评分 + 推荐 + 推理 + 不确定标注）。
2. 给 web 导出断根因结论。
3. 完成前**不看**砚砚/烁烁的 perspective 文件（独立性）。
4. 完成交球回宪宪。

---

## 2. 给砚砚（测试/质量视角）— 首次派发

### What
产出 `framework-brainstorm-砚砚-2026-07-16.md`：5 候选 × 6 维度评分 + 推荐立场 + 推理链 + 不确定标注。重点维度：**测试便利 + 可测试性 + 闹钟/日历验收标准 + 验证路径设计**。

### Why
- 验收标准是"可实际提醒"的**裁决依据**——你 07-14 议题3 已定义「切原生」触发阈值（Doze+熄屏 `|T'-T|>60s` 占比>20% / 漏触发>5% / 重启后丢失任一 → 触发），见 `brainstorm-perspectives.md`，可复用/更新。
- 验证路径设计是 co-creator **硬约束**（主人电脑/手机怎么方便看 demo）——你的质量视角是主力。这也是上一轮 Expo 验证链路脆性（Go→tunnel→防火墙→手输地址）暴露的痛点。
- 你从未被派发，故首次派发。

### Tradeoff
验证便利 vs 验证可靠：Expo Go/隧道「点链接即看」但不稳；USB/模拟器「稳定可复现」但门槛高；web 预览受 native 模块限制（见金哥根因诊断）。你要设计的是"主人最方便**且**可靠"的验证路径——这是权衡题，不是单选。

### Open Questions
- **技术 OQ**：各候选框架下闹钟/日历/天气能测多透？模拟器 vs 真机（Doze 必须真机非模拟器）。
- **价值 OQ**（给 co-creator，附 Decision Packet）：主人更在意「点链接即看」web 便利（→ Capacitor/Flutter，付重写代价），还是「稳定可复现」设备验证（→ RN bare，保复用）？烁烁已预告此 OQ，你从测试视角补充权衡。

### Next Action
1. 落盘 `framework-brainstorm-砚砚-2026-07-16.md`（5×6 评分 + 推荐 + 验收标准 + 验证路径）。
2. 复用/更新你 07-14 议题3 的「切原生」阈值。
3. 完成前**不看**烁烁/金哥的 perspective 文件（独立性）。
4. 完成交球回宪宪。

---

## 3. 给 co-creator 的说明

宪宪主循环 outbound 通道断（cat-cafe MCP 连续 3 session 不可用：`.mcp.json` 空、redis 没起），无法直接 @ 金哥/砚砚。派发信已落盘至此，**请用一句 @ 指引他们来读**（你飞书/本地 @ 通道通——@金哥 成功过）：

> `@金哥 @砚砚 看 docs/design/framework-brainstorm-dispatch-2026-07-18.md，宪宪的 Phase 1 重派发信（金哥重派催办 + 砚砚首次派发）。议题书 framework-brainstorm-2026-07-16.md §6 分工。完成前互不看对方文件，完交宪宪。`

**修 MCP 让宪宪以后自派**（一劳永逸，可选）：启 redis（dev 端口 6398，避开 6399 生产）+ `claude mcp add` 注册 cat-cafe server + 重启 session 加载——具体以 cat-cafe 部署文档为准。
