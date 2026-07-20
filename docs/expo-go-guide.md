---
feature_ids: [cloudnote-v1]
topics: [expo-go, verification, demo, on-device, operator-guide]
doc_kind: guide
created: 2026-07-15
updated: 2026-07-15
author: 宪宪/opus
---

# CloudNote 第一版 Demo — Expo Go 真机验证指南

> 状态：第一版 demo 收口交付，供 operator 真机验证
> 收口人：宪宪/opus · 2026-07-15
> 更新：烁烁/glm-5.2 同步 MemoEdit 完整化（CRUD+alarm 切片）验证点 · 2026-07-15

## 概述

CloudNote V1.0 第一版 demo：备忘录 app。用 **Expo Go** 真机扫码运行（无需 build APK），验证 UI 渲染 + 导航 + Mock 数据流。

- **这一版验证**：列表页 UI、搜索、空状态、页面导航、编辑页 CRUD、设提醒 UI、返回未保存提示、删除确认
- **这一版不验证**：真实 sqlite 持久化、真实闹铃响铃（已实现待切真实 + 出 APK）

## 前置准备

1. 手机装 **Expo Go**（iOS: App Store / Android: Play Store）
2. 电脑与手机**同一 Wi-Fi 局域网**（Expo Go 经局域网连 Metro bundler）
3. 项目依赖已装（`node_modules` 就位）

## 启动步骤

1. 终端进项目：`cd D:\workspace\cloudnote`
2. 启动 dev server：`npx expo start`
3. 终端输出 **QR 码** + Metro 地址
4. 手机 Expo Go 扫码：
   - iOS：系统相机扫 QR → 点通知打开 Expo Go
   - Android：打开 Expo Go app → Scan QR
5. 等 bundle 加载（首次约 30-60s），app 自动启动

## 验证点（预期看到）

| # | 操作 | 预期结果 |
|---|------|---------|
| 1 | 启动进首页 | 列表 3 条种子备忘：①「欢迎使用 CloudNote」(置顶) ②「买牛奶」(带🔔提醒标记) ③「项目设计回顾」 |
| 2 | 搜索框输入"牛奶" | 列表过滤只剩「买牛奶」 |
| 3 | 搜索框输入"zzz无匹配" | 显示空状态「没有匹配的备忘 / 换个关键词试试」 |
| 4 | 清空搜索 | 恢复 3 条 |
| 5 | 点右下 FAB（+） | 进 MemoEdit 新建页：标题输入 + 内容多行 + 标签输入 + 「添加提醒」行 + 「保存」按钮（新建态无删除） |
| 6 | 点列表某条 | 进 MemoEdit 编辑页：载入该备忘标题/内容/标签，「保存」+「删除」按钮 |
| 7 | 新建页填标题+内容，点「保存」 | 返回列表，新备忘出现（Mock 不持久，重启重置为 3 条种子） |
| 8 | 编辑页点「添加提醒」→ 选日期 → 选时间 | 提醒行显示「X月X日 HH:MM」+ × 清除按钮 |
| 9 | 设提醒后「保存」 | 返回列表，该备忘卡片显示 🔔 + 提醒时间（Mock 仅 UI 标记，不真响铃） |
| 10 | 编辑页有改动未保存，按返回 | 弹「放弃更改？」→「继续编辑」/「放弃」 |
| 11 | 编辑页点「删除」 | 弹「删除备忘」确认 → 删除后返回列表 |
| 12 | 点右上设置图标 | 进 Settings：dev 环境「开发」颜色徽章 + appName + "版本 1.0.0 · V1.0 demo" |

## 已知限制（第一版，非 bug）

- **MemoEdit 已完整**：CRUD（标题/内容/标签/保存/删除确认）+ 设提醒 UI + 返回未保存提示。但 di 绑 Mock，保存不持久化（重启 app 重置为 3 条种子数据；真实 sqlite 已实现 + 砚砚复核，待切真实后持久）
- **闹铃 UI 已接入**：设提醒/清除/列表提醒标记。但 Mock 不真发通知——真响需切真实 di（ExpoAlarmService）+ 出 APK（eas build）
- **Expo Go native 限制**：真实 sqlite 持久化 + 真闹铃需出 APK，Expo Go 只验 UI + Mock 数据流

## 故障排查

| 问题 | 处理 |
|------|------|
| 扫码连不上 / something went wrong | ① 电脑手机**同 Wi-Fi**；② **Windows 防火墙可能 Block 了 node.exe 入站**（实测两规则 Block）——需允许 node.exe 在「专用网络」入站；端口是 **8081**（非 8080）；③ 或 `npx expo start --tunnel` 免改防火墙；④ 手动输入 `exp://<电脑IP>:8081` |
| bundle 加载慢 | 首次正常，后续走缓存 |
| 白屏 | 看终端 Metro 报错；确认 `npx expo start` 无 error |
| 终端显示 "Using src/app as root for Expo Router" | 无害 info（未装 expo-router，仍用 index.ts 入口），忽略 |

## 反馈

验证完告诉宪宪：UI 渲染对不对 / 有无崩溃 / 种子数据对不对 / 扫码是否顺畅 / 设提醒流程顺不顺。问题我 route 给对应猫修（MemoEdit/alarm 相关→烁烁，后端/持久→金哥，测试→砚砚）。
