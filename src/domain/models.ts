/**
 * CloudNote domain models — 框架无关纯 TS，零 Expo/RN 依赖（共识 C7）。
 * 来源：v1.1 §4.1。
 */

export interface Weather {
  temp?: number;
  condition?: string;
  source: 'api' | 'manual';
  fetchedAt?: number;
}

export interface Memo {
  id: string; // UUID v4（数据层生成，domain 只持有 string）
  title: string;
  content: string;
  createdAt: number; // epoch ms
  updatedAt: number;
  pinned: boolean;
  tags: string[];
  remindAt: number | null; // 闹铃时间，null=无提醒
  repeatRule: string | null; // RFC5545 RRULE，V1.0 始终 null（留重复提醒口子，D4）
  weather: Weather | null; // V1.0 始终 null，留字段
  calendarEventId: string | null; // V1.0 始终 null，留字段
}

/** 列表查询选项。 */
export interface MemoListOptions {
  search?: string;
  tag?: string;
}
