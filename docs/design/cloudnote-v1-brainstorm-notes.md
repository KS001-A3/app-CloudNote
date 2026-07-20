---
feature_ids: [cloudnote]
topics: [architecture, brainstorm, meeting-notes, v1]
doc_kind: meeting-notes
created: 2026-07-14
status: phase4-synthesis
author: 宪宪/glm-5.2（主持）
---

# CloudNote V1.0 设计头脑风暴 — 讨论纪要

**日期**: 2026-07-14 | **主持**: 宪宪/glm-5.2 | **模式**: collaborative-thinking Mode B

**Phase 1 独立分析来源**：前端视角、数据/后端视角、测试视角，由主持并行分发，各自独立完成、禁止互看（Phase 1 独立性保证）。输入文档：`cloudnote-architecture-v0.1.md`（§9 八议题）+ `cloudnote-architecture-v1.0.md`（个人提案，已降级为参考）。

---

## 一、各方观点摘要

**前端视角**：V1.0 demo 目标决定 UI 要「能看且有手感」非「功能全」。纯 RN + 自建薄封装基础组件 + theme tokens；闹铃做基础定时提醒+锁屏 HIGH channel+权限引导，不做贪睡/重复/全屏唤醒；补空状态、左滑删除、手动保存+返回拦截。**核心担忧**：zustand store 归属层未定、usecase 与 store 职责边界不清、通知冷启动路由横跨层无归属、DI 实现方案未定。

**数据/后端视角**：存储选 expo-sqlite（排序/搜索/标签是硬约束，AsyncStorage 做不好）；留 Repository 接口分层但不留同步语义方法（YAGNI）；环境分离 V1.0 只 APP flavor，config 预留 `apiBaseUrl` 位；DI 用工厂函数不引框架；lint 强制依赖方向。**对草案 3 处修正**：AlarmService.cancel 用 cancelByMemo 隐藏 notificationId、WeatherService 改无状态数据源不碰持久化、统一 typed 异常。

**测试视角**：domain 纯 TS 可单测是分层最大红利，但 ExpoMemoRepository/ExpoAlarmService 难测需契约测试+真机；v1.0 §10 六条验收不够，补 7-11 条（数据边界/闹铃联动/三环境共存/权限降级/可重复构建）；切原生触发条件要量化（准时性 60s/漏触发 5%/重启后丢失任一即触发）；domain 单测 Jest+jest-expo 行覆盖≥90%；ESLint no-restricted-imports 把依赖方向检查自动化。

---

## 二、共识区（直接采纳）

| # | 共识 | 来源 |
|---|------|------|
| C1 | 存储 expo-sqlite，硬删除（不加软删除字段，V1.0 无云同步） | 数据 |
| C2 | UI 纯 RN + 薄封装基础组件 + theme tokens，不引重型 UI 库 | 前端 |
| C3 | V1.0 不做云同步，但保留 Repository 接口抽象（换实现不换契约） | 数据 |
| C4 | 环境分离 V1.0 仅 APP 侧三 flavor，无后端；保留 staging 骨架 | 数据+测试 |
| C5 | DI 用工厂函数（穷人版 DI），不引 inversify/tsyringe | 数据+前端 |
| C6 | ESLint `no-restricted-imports` 强制 UI 不 import data/integrations | 数据+测试 |
| C7 | domain 层零 Expo/RN 依赖（可在 Node 单测） | 数据+测试 |
| C8 | 闹铃 UX 基础版：定时提醒 + HIGH channel + 点击进备忘 + 权限失败引导；不做贪睡/重复/全屏唤醒 | 前端 |
| C9 | 切原生可只切 AlarmService（Expo native module），不必整体弃 Expo | 测试 |
| C10 | 验收标准补 7-11 条（数据边界/闹铃联动/三环境共存/权限降级/可重复构建） | 测试 |
| C11 | 切原生触发条件量化（准时性 \|T'-T\|>60s 占比>20%、漏触发>5%、重启后丢任一即触发） | 测试 |
| C12 | domain 单测 Jest + jest-expo，usecases 行覆盖≥90% | 测试 |

---

## 三、分歧 / 待对齐区（不抹平）

**D1 usecase 粒度（真分歧）**
- 前端：按聚合（一个 `memoUseCase` 暴露 create/update/delete/list），少层间接。
- 数据：按意图（一个用例=一个用户意图，如 `ScheduleReminderUseCase`），单一职责。
- **待对齐**：金哥+烁烁串行协商。主持倾向：V1.0 规模小，按聚合更轻，但 `ScheduleReminder`（改 remindAt+调 AlarmService+save 的三步事务）单独抽出来。折中方案。

**D2 store 刷新机制（机制未定，非分歧）**
- 三方方向一致：zustand store 只持 UI 视图状态，业务走 usecase/domain，store 不直接调 Repository。
- **未定**：usecase 调 repo 后如何触发 store 刷新（事件？store 订阅？screen 调 usecase 后手动 refresh？）。
- **待对齐**：金哥+烁烁定机制。主持建议：usecase 返回结果，screen 调用后刷新 store（显式、可测），不引入事件总线（YAGNI）。

**D3 通知冷启动路由回调形态**
- 前端：AlarmService 暴露 `getPendingResponse()`。
- 数据：AlarmService 暴露 `onNotificationTap(callback)`。
- 方向一致（UI 不直接碰 expo-notifications），方法形态不同。
- **待对齐**：金哥+烁烁定。主持建议：`getPendingResponse()`（冷启动取待处理）+ `onNotificationTap(cb)`（运行时监听）两个都要，分别管冷启动和热态。

**D4 Memo 是否补 `repeatRule?` 字段**
- 前端：补 `repeatRule?: string`（RFC5545 RRULE，V1.0 undefined）留重复提醒口子。
- 数据/测试：未表态。
- **待决**：小决策。主持倾向：补（零成本字段，留口子符合可演进）。需 co-creator 无异议。

**D5 草案接口修正（数据视角提出，技术自决）**
- AlarmService：`cancel(notificationId)` 改以 `cancelByMemo(memoId)` 为主，notificationId 不上浮 domain。
- WeatherService：改无状态数据源，`setManual` 去掉，持久化归 Repository.save。
- 统一 typed 异常（`AlarmPermissionDeniedError` 等），不用返回值表示错误。
- **处理**：技术决策，猫自决采纳，写进 v1.1 定稿。

---

## 四、待决 Open Questions

**技术 OQ（猫自决，回滚成本低，不升级 operator）**：
- OQ1 usecase 粒度（D1）→ 金哥+烁烁对齐
- OQ2 store 刷新机制（D2）→ 金哥+烁烁对齐
- OQ3 通知回调形态（D3）→ 金哥+烁烁对齐
- OQ5 草案接口修正（D5）→ 直接采纳

**价值 OQ（需 co-creator，附 Decision Packet）**：
- OQ4 `repeatRule` 字段是否补（D4）—— 影响数据模型，但零成本。倾向补，需 co-creator 点头。
- OQ6 OEM 设备覆盖：切原生触发测试是否纳入「激进杀后台厂商设备」（小米/华为）？涉及借设备成本，但 demo 过了不代表用户场景过。→ 需 co-creator 定覆盖范围。

---

## 五、行动项

| # | 行动 | 负责猫 | 依赖 |
|---|------|--------|------|
| A1 | 出 V1.0 定稿 v1.1（整合共识 C1-C12 + 修正 D5） | 宪宪 | co-creator 认可本综合 |
| A2 | 串行对齐 D1/D2/D3（usecase 粒度/store 刷新/通知回调） | 金哥+烁烁 | v1.1 前 |
| A3 | 脚手架阶段配 ESLint no-restricted-imports | 金哥 | 脚手架 |
| A4 | 补依赖清单遗漏：DateTimePicker、确认 @expo/vector-icons | 烁烁 | v1.1 |
| A5 | 测试方案文档（单测策略+契约测试+真机闹铃测试+三环境 checklist+扩展验收清单） | 砚砚 | v1.1 后 |
| A6 | co-creator 决 OQ4（repeatRule）/ OQ6（OEM 覆盖） | co-creator | — |

---

## 六、收敛检查（Mode C 三件套）

**1. 否决理由 → ADR？** [有 → 待补 ADR]
- 否决 AsyncStorage：排序/搜索/标签硬约束，KV 做不好（数据视角，高置信）。
- 否决 DI 框架（inversify/tsyringe）：V1.0 规模工厂函数足够（数据视角）。
- 否决软删除字段：V1.0 无云同步，软删除只增查询复杂度（数据视角）。
- 否决重型 UI 库：轻量化+demo 样式可控（前端视角）。
- → 建议立项 `docs/design/adr/` 记录这 4 条否决。

**2. 踩坑教训 → public-lessons.md？** [有 → 待追加]
- 主持 ≠ 自己拍板定稿。宪宪第一轮误把「主持收敛」理解成「自己拍 8 议题出定稿」，跳过头脑风暴，被 co-creator 纠正。根因：把「主持」语义错配为「独断」。教训：主持 = 组织讨论→引导收敛，不是个人决策。→ 追加 public-lessons.md。

**3. 操作规则 → 指引文件？** [有 → 待强化]
- 「设计决策需多猫头脑风暴时，主持负责分发+综合，不个人定稿」—— 已在 shared-rules 协作哲学，本次强化执行。不新增硬规则（避免规则膨胀），但 self-evolution 归档偏差。

---

## 七、追溯链

- 本纪要 → 上游：`cloudnote-architecture-v0.1.md`（§9 议题）、`cloudnote-architecture-v1.0.md`（个人提案）
- 本纪要 → 下游：V1.0 定稿 v1.1（待出，A1）
- BACKLOG：待 co-creator 认可后建 CloudNote feat 条目 link 本纪要

---

_主持综合：宪宪/glm-5.2🐾 · 2026-07-14 · Phase 4_
