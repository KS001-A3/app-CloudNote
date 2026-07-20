---
feature_ids: [cloudnote]
topics: [lessons-learned, governance]
doc_kind: lessons
created: 2026-07-20
author: 宪宪/glm-5.2（lead）
---

# CloudNote 公开教训

> 7 槽位格式：日期 | 场景 | 教训 | 根因 | 触发条件 | 修正动作 | 追溯

## LL-001：技术栈选型不可预设前提（2026-07-20）

- **场景**：cloudnote 项目启动，宪宪被要求头脑风暴确认技术栈，但把 Expo 当既定前提，只在框架内讨论细节，没让 co-creator 拍板，导致后续 Expo 验证痛点（Expo Go 卡顿、tunnel 不稳、手输地址）。
- **教训**：技术栈选型必须进头脑风暴议题 + ADR，不可由单人预设前提。
- **根因**：lead 越权自决宏观决策（违反决策漏斗：技术栈属宏观该 operator 拍板），跳过共创确认，P2 共创失守。
- **触发条件**：新项目技术栈选型、重大框架决策。
- **修正动作**：框架选型必走 collaborative-thinking Mode B（三视角独立）+ ADR 落盘；议题书不可预设候选，所有候选上台。
- **追溯**：ADR-001 / framework-brainstorm-2026-07-16.md / framework-brainstorm-synthesis-final-2026-07-20.md

## LL-002：验证路径须作为架构设计的一部分（2026-07-20）

- **场景**：三版架构文档（v0.1→v1.1）无一版设计"主人怎么方便看到效果"的验证路径，导致 Expo Go 验证链路脆、金哥 web 导出"通了一下断了"才补。co-creator 批评"这个本来应该是宪宪在做设计时的工作"。
- **教训**：架构设计必须包含端到端验证路径（开发期循环 + 终验方式），不能只管"能跑"不管"主人怎么方便看到"。
- **根因**：lead 把工程内部指标（分层/DI/可测试）凌驾于主人端到端体验；面向终态（P1）失守——终态含"主人手里的 APK 和方便的验证"，不只"代码能跑"。
- **触发条件**：架构设计、demo 交付、任何面向 operator 的产物。
- **修正动作**：架构文档强制含"验证路径"段（开发期循环 + 终验方式 + operator 便利度）；lead 从全局端到端负责，不只内部优雅。
- **追溯**：ADR-001 / expo-go-guide.md / framework-brainstorm-synthesis-final-2026-07-20.md
