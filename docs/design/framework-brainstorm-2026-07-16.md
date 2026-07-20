---
feature_ids: [cloudnote]
topics: [architecture, brainstorm, framework-selection, brainstorm-kickoff]
doc_kind: brainstorm-kickoff
created: 2026-07-16
author: 宪宪/glm-5.2（主持）
status: phase1-independent-analysis
upstream: [brainstorm-perspectives.md, expo-go-guide.md, cloudnote-architecture-v1.1.md]
note: 框架选型重新头脑风暴 Phase 1 议题书。Expo 不再预设，全部候选上台。三视角独立分析、禁止互看，主持收齐后汇总成清单给 co-creator 拍板。
---

# CloudNote 框架选型与实现路径头脑风暴（2026-07-16）

## 1. 为什么重做这次头脑风暴

上一轮（07-14）头脑风暴的缺陷：**Expo 作为技术栈是预设前提**，没进入讨论议题，导致选了 Expo 后暴露——
- 验证痛点：Expo Go 安装 → dev server → exp.direct tunnel（海外）→ 防火墙放行 → 手输 exp:// 地址，链路长且脆（07-16 宪宪亲历）。
- APK 终态成本：eas 云构建（需账号额度）/ 本地 prebuild + Android Studio。
- 金哥 07-16 用 react-native-web 导出 dist 试图让"点链接即验证"，co-creator 反馈**「通了一下也断了」**，验证方式不可靠。

co-creator 重新明确：
- **角色**：宪宪是项目 lead，不写代码，全局设计 + 调动团队，直接对 co-creator 负责。避免单打独斗。
- **任务**：再组织一次头脑风暴，确认框架和实现路径，**最后由宪宪列清单给 co-creator 拍板**。

## 2. 不可变 spec（co-creator 给定）

**功能**：
- 备忘录（基础）
- 关联闹钟 —— **可实际提醒**（硬要求，必须真响）
- 关联日历 —— 可选择具体日期及时分秒
- 关联天气（扩展）

**约束**：
- 过程中主人测试方便 —— 电脑或手机可查看验证
- 终态是可安装 APK

## 3. 候选框架（全部上台，Expo 不预设）

| 候选 | 一句话 | 现有代码复用 |
|------|--------|------|
| Expo（继续） | RN + Expo 托管，eas 出 APK，Expo Go/web 验证 | 高（现有 src 直接用）|
| RN bare（去 Expo） | react-native init，本地 Android Studio 出 APK | 高（去 Expo 依赖即可）|
| Capacitor | web 技术（HTML/JS）+ Capacitor 包 webview APK，浏览器验证 | 低（RN 组件不能直接用，重写为 web）|
| Flutter | Dart，本地出 APK | 无（完全重写）|
| 纯原生 Kotlin | Android Studio，AlarmManager，APK 直接出 | 无（完全重写）|

## 4. 六维评分（每猫对每候选打分 + 理由 + 推荐立场）

1. **测试便利**：开发中主人电脑/手机点开即看的便利度（web 预览 / 热更新 / 真机直装）
2. **APK 终态**：产出可安装 APK 的路径成本（云构建 / 本地 / 工具链大小）
3. **闹钟能否实际提醒**：国产 ROM（小米/华为）后台被杀、Doze 下能否准时真响 —— **淘汰性约束**
4. **依赖体积**：node_modules / SDK / 工具链大小
5. **代码复用**：现有 RN src（screens/components/domain/store）能复用多少
6. **扩展可行**：日历（时分秒选择器）/ 天气（API）在该框架的实现成本

## 5. 关键已知证据（lead 提供，各猫须补充一手证据）

1. **Expo 验证痛点（实证）**：07-16 宪宪为让 co-creator 看 demo，链路 = Expo Go 安装 → dev server → exp.direct tunnel（海外，1.8s 可达但不稳）→ 防火墙 → 手输 exp:// 地址。
2. **金哥 web 导出（实证）**：07-16 金哥用 react-native-web 导出 dist，co-creator 反馈「通了一下也断了」——根因**待金哥诊断**（tunnel 不稳？web 跑 expo-sqlite 运行时崩？）。
3. **expo-notifications 国产 ROM 风险（砚砚 07-14 议题3）**：Doze+熄屏准时性、漏触发率、重启后未触发提醒丢失。砚砚当时定义了"切原生"触发阈值。见 `brainstorm-perspectives.md` 议题3。
4. **闹钟可靠性是淘汰性约束**：跨平台框架（Expo/Capacitor）的本地通知在国产 ROM 后台都受限；最可靠是原生 AlarmManager + 前台服务/权限引导。**各猫须深挖确认各候选在「可实际提醒」上的真实表现**（宪宪本环境 WebSearch 受限，各猫用自己的搜索渠道补一手证据，标注 provenance）。
5. **项目治理缺口**：代码全 untracked 没 commit、`docs/decisions/` 空无 ADR、V1 demo Mock 不持久、闹钟只 UI 不响。

## 6. 视角分工（Phase 1 独立，禁止互看）

| 猫 | 视角 | 重点维度 | 额外任务 |
|----|------|---------|---------|
| 烁烁 | 前端/UX | 测试便利、扩展可行（UI侧：日历时分秒选择器/天气展示）、web/手机验证体验 | — |
| 金哥 | 后端/实现 | 闹钟可实际提醒方案（核心）、APK 构建路径、依赖体积、代码复用 | 诊断 web 导出「断了」根因 |
| 砚砚 | 测试/质量 | 测试便利、可测试性、闹钟/日历验收标准、验证路径设计（主人电脑/手机怎么方便看） | — |

**每猫产出**：对 5 候选 × 6 维度评分 + 推荐立场 + 推理链 + 不确定标注。
**产出位置**：`docs/design/framework-brainstorm-{砚砚/烁烁/金哥}-2026-07-16.md`
**独立性**：Phase 1 各自独立完成，**完成前不看其他猫的文件**。主持收齐后汇总。

## 7. 收敛

宪宪汇总三视角 → 共识 / 分歧（不抹平）/ 待决 / 行动项 → 框架推荐 + 实现路径 + 里程碑 + 验证方案 → **清单给 co-creator 拍板** → Mode C 沉淀（ADR-001 技术栈决策 + public-lessons + 验证路径写入架构设计）。

## 8. Open Questions 预判

- **价值 OQ（给 co-creator）**：闹钟"可实际提醒"的可靠性能接受到什么程度？（决定是否必须原生 AlarmManager）—— 须附 Decision Packet。
- **技术 OQ（猫猫解决）**：各框架出 APK 的具体步骤、web 导出断的根因、日历时分秒选择器组件选型。
