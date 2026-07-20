---
feature_ids: [cloudnote]
topics: [architecture, adr, framework-selection, decision]
doc_kind: adr
created: 2026-07-20
author: 宪宪/glm-5.2（lead）
status: decided
upstream: [framework-brainstorm-synthesis-final-2026-07-20.md, framework-brainstorm-金哥-2026-07-16.md, framework-brainstorm-烁烁-2026-07-16.md, framework-brainstorm-砚砚-2026-07-16.md]
deciders: [co-creator（拍板）, 宪宪（lead）, 砚砚, 烁烁, 金哥（三视角 Phase 1）]
---

# ADR-001：CloudNote 技术栈与构建路径决策

## 决策（2026-07-20 co-creator 拍板）

**继续 Expo SDK（代码 0 改写）+ GitHub Actions 云构建出 APK + 不用 Expo Go + 闹钟 expo-notifications 先用、AlarmService port 分阶段切原生。**

## 理由

1. **APK 终态 + 依赖少**（co-creator 首要诉求）：GitHub Actions 云构建，本地零装 Android 工具链，不绑 Expo 账号/eas。GitHub 可达实测（github.com HTTP 200 / 0.9s，api.github.com 200 / 0.36s，2026-07-20）。
2. **代码 100% 复用**：继续 Expo SDK，0 改写，最快出 APK。金哥实测 domain/config/store/theme/utils 零 Expo 耦合，耦合集中在 data/alarm/icons（已 port 化）。
3. **解 Expo 卡顿**：co-creator 之前卡的 Expo Go 不用，开发期直接装 APK 验（co-creator 确认"每次重装 APK 够用"）。
4. **闹钟硬要求有解**：AlarmService 已 port 化（`src/domain/ports.ts` 实证），expo-notifications 先用，不达标仅切原生模块，UI/domain/store 不动。

## 否决的候选

- **Capacitor / Flutter / 纯原生 Kotlin**：UI 全重写 / 零复用，P1 绕路（三猫共识）。
- **eas 云构建**：虽零本地工具链，但绑 Expo 账号 + 海外网络配额 + co-creator 对 expo 体验负面。GitHub Actions 更通用、不绑框架、复用现有 GitHub remote（`KS001-A3/app-CloudNote`）。
- **RN bare（去 Expo）**：复用 ~80% + notifee 闹钟稍稳，但 25% 改写 + 闹钟可靠性不优于"Expo+port 切原生"。作 **fallback**（若 GitHub Actions 不稳或 co-creator 坚持去 expo）。

## 实现路径（金哥执行依据）

- **M1 配 GitHub Actions workflow + 出第一个 APK**：
  - workflow：`setup-java` + `setup-android-sdk` + `expo prebuild --platform android` + `cd android && ./gradlew assembleRelease` → upload APK artifact
  - `di.ts` 切真实实现（ExpoMemoRepository + ExpoAlarmService，注释说仅改两行）
  - 产物：co-creator 从 GitHub Actions artifact 下载 APK → 安卓装机验 UI/CRUD
- **M2 闹钟真机验证**：co-creator 真机跑砚砚阈值 A/B/C（设时间到点响 + 杀 app/熄屏/省电）。达标收工。
- **M3 闹钟切原生（条件触发）**：expo-notifications 不达标 → 仅换 AlarmService 实现为原生 AlarmManager 模块（BOOT_COMPLETED + 前台服务 + SCHEDULE_EXACT_ALARM），GitHub Actions 重建。port 不变，UI/domain 不动。
- **M4 日历/天气扩展**：填 CalendarService/WeatherService port 骨架，框架无关。

## 教训（同步进 public-lessons.md）

1. 技术栈选型不可预设前提——Expo 上次被当既定前提跳过头脑风暴，导致验证痛点。框架必须进议题、进 ADR。
2. 验证路径要作为架构设计的一部分——不能只管"能跑"不管"主人怎么方便看到"。三版架构文档无一版设计验证路径，是 lead 失职。

## 收敛检查（Mode C）

1. 否决理由 → ADR？[已补本文件"否决的候选"段]
2. 踩坑教训 → public-lessons？[已补 docs/public-lessons.md LL-001/LL-002]
3. 操作规则 → 指引文件？[待补 CLAUDE.md/AGENTS.md：框架选型决策必走决策漏斗 + ADR 强制 + 架构文档强制含验证路径段——下一 session 补]
