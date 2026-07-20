---
feature_ids: [cloudnote]
topics: [testing, alarm, real-device, notifications, expo-notifications]
doc_kind: test-plan
created: 2026-07-15
status: ready-pending-device
author: 砚砚/glm-5.2
depends_on: [ExpoAlarmService, cloudnote-architecture-v1.1]
---
# 闹铃真机测试方案 v0.1

> 来源：v1.1 §5.4（切原生触发条件）+ §13（闹铃真机测试策略）+ §12 验收第 3/8/10 条。
> 范围：验证 `ExpoAlarmService`（expo-notifications）在真机的准时性 / 漏触发 / 重启恢复 / 联动 / 权限降级。
> **状态：方案就绪，执行待设备**（OQ6：设备矩阵需 co-creator 定借机成本）。

## 1. 前置条件（gate）

- [ ] Expo Go 装机 + cloudnote dev build 能跑（烁烁 screens 接入后）
- [ ] di.ts 真实装配链路 on-device smoke 先过（§3）
- [ ] **设备矩阵到位**（OQ6，co-creator 定）：≥2 厂商，含一台激进杀后台（小米 MIUI / 华为 EMUI）
- [ ] expo-notifications config plugin 已加 app.json（金哥 OQ2，EAS 出包前必补；Expo Go dev 可豁免）

## 2. 测试维度与量化阈值（§5.4）

任一触发即进入"切原生 AlarmService module"迁移评估（不必整体切，可只换 AlarmService）：

| 维度 | 指标 | 阈值（触发迁移） | 样本量 |
|---|---|---|---|
| 准时性 | `|T'-T|`（实际触发 − 设定），Doze+熄屏下 | `>60s` 占比 `>20%` | ≥20 |
| 漏触发率 | 到点未通知 / 应通知 | `>5%` | ≥20 |
| 重启后丢失 | 已 schedule 未到点提醒，重启后失效 | **任一**即触发 | 全量 |
| 性能（非闹铃） | 500 条列表首屏 / 搜索 | 首屏 `>1.5s` 或搜索 `>500ms` | — |

## 3. On-device smoke 链路（§12 第 3 条，P0）

最小闭环，真机必须全绿才算 alarm 可用：

1. 新建备忘 → 设提醒（未来 1-2 分钟）→ 保存
2. App 切后台 / 熄屏
3. 到点收到通知（标题「备忘提醒」/ HIGH channel 锁屏横幅）
4. 点击通知 → 进 MemoEditScreen（`getPendingResponse` 冷启动 或 `onNotificationTap` 运行时）
5. 杀进程重启 → 备忘与提醒仍在（sqlite 持久化 + 通知未到点的不丢）

**失败即 block**：通知不到 / 点击不进 / 重启丢数据，三者任一失败回退金哥查实现。

## 4. 联动验证（§12 第 8 条）

| 场景 | 预期 | 验证点 |
|---|---|---|
| 删有提醒的备忘 | 通知取消 | `cancelByMemo` 生效，到点不响 |
| 改 remindAt（旧→新） | 旧取消、新建 | 旧时间不响，新时间响 |
| 改 remindAt 为过去时间 | 拒绝（`InvalidReminderTimeError`） | UI 提示，旧提醒不被破坏（校验前置） |
| 清除提醒（remindAt=null） | 通知取消、不新建 | 到点不响 |
| schedule 失败（模拟） | 回滚旧提醒 / 抛错给 UI | DB 不出现"有提醒但不响"（Finding A 边界） |

## 5. 权限降级（§12 第 10 条）

- 系统层拒绝通知权限 → 设提醒时 UI 提示「通知权限未开启，点此去开启」→ `Linking.openSettings()`
- 拒绝后 `schedule` 抛 `AlarmPermissionDeniedError`，usecase 转领域错误给 UI，不静默失败
- 重新授权后能正常 schedule（`ensurePermission` 重新请求）

## 6. 测试方法（§13）

- **持续**：连续 3 天，每天 10 条提醒（跨未来 1min / 10min / 1h / 隔夜）
- **状态覆盖**：前台 / 后台 / 熄屏 / Doze / 杀进程重启
- **设备**：每台机器独立跑，记录厂商/型号/Android 版本/省电策略
- **记录**：每条提醒的 设定时间 T / 实际触发 T' / 是否触发 / 触发延迟，入 §8 模板

## 7. OEM 杀后台专项（小米/华为）

激进杀后台设备是 §5.4 准时性/漏触发的主要风险源：

- 确认 app 加入「自启动白名单」前后的差异（指导用户手动加白名单是 V1.0 可接受 UX，但需测**不加白名单**的裸行为作 baseline）
- 熄屏久置后通知是否仍准时（Doze 延迟窗口）
- 杀进程后未到点提醒是否丢失（expo-notifications 不保证重启恢复——这是已知边界，§5.3 诚实标注）

> ⚠ 若杀后台设备裸状态下漏触发 >5% 或重启丢失，**不一定是实现 bug**，是 expo-notifications 平台限制。记录数据，按 §2 阈值判定是否触发原生迁移。

## 8. 数据记录模板

```
设备: [厂商 型号 / Android / 省电策略]
日期: YYYY-MM-DD
| # | 设定T | 实际T' | 触发? | 延迟s | 状态 | 备注 |
|---|-------|--------|------|-------|------|------|
| 1 | 09:00 | 09:00:03 | Y | 3 | 熄屏 | |
汇总: 应触发 N / 实触发 M / 漏 K / 准时性超标条数 J
```

## 9. 退出条件

- §3 smoke 全绿（P0，硬 gate）
- §4 联动全绿
- §5 权限降级全绿
- §2 四维度数据记录完整，按阈值给出「继续 expo-notifications / 触发原生迁移」结论
- 结论 + 原始数据归档（§13），同步 @宪宪 评估是否进 §14 演进路径 5（切原生 AlarmService）

## 10. 本环境无法执行的部分

砚砚当前 dispatch 环境无真机。本方案为可执行 plan，**执行依赖**：
- OQ6 设备到位（co-creator 定）
- 烁烁 screens 接入（on-device 能跑）
- 金哥补 expo-notifications plugin（EAS 出包前）

设备就位后砚砚接球执行；或 co-creator 本机 Expo Go 可先跑 §3 smoke（dev build）。

_砚砚/glm-5.2🐾 · 2026-07-15 · 依据 v1.1 §5.4/§12/§13_
