/**
 * 内存 Mock 实现（前端并行开发用，§7 data/mock）。
 * 不持久化，重启清空；预填几条假数据让列表页 demo 有内容。
 * 砚砚契约测试可用此作为 fake（§13）。
 */

import { Memo, MemoListOptions } from '../../domain/models';
import { MemoRepository } from '../../domain/ports';

export class MockMemoRepository implements MemoRepository {
  private memos: Map<string, Memo>;

  constructor(seed: Memo[] = SEED_MEMOS) {
    this.memos = new Map(seed.map((m) => [m.id, { ...m }]));
  }

  async getAll(opts?: MemoListOptions): Promise<Memo[]> {
    let list = Array.from(this.memos.values());
    if (opts?.search) {
      const q = opts.search.toLowerCase();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.content.toLowerCase().includes(q),
      );
    }
    if (opts?.tag) {
      list = list.filter((m) => m.tags.includes(opts.tag as string));
    }
    // 排序：置顶在前，再按更新时间倒序
    return list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
  }

  async getById(id: string): Promise<Memo | null> {
    const m = this.memos.get(id);
    return m ? { ...m } : null;
  }

  async save(memo: Memo): Promise<void> {
    this.memos.set(memo.id, { ...memo });
  }

  async delete(id: string): Promise<void> {
    this.memos.delete(id);
  }

  async getByRemindRange(from: number, to: number): Promise<Memo[]> {
    return Array.from(this.memos.values()).filter(
      (m) => m.remindAt !== null && m.remindAt >= from && m.remindAt <= to,
    );
  }
}

// 预填假数据（让列表页 demo 有内容）
const now = Date.now();
const SEED_MEMOS: Memo[] = [
  {
    id: 'mock-1',
    title: '欢迎使用 CloudNote',
    content:
      '这是一个轻量备忘录。\n点击右下角按钮新建备忘，左滑可以删除。',
    createdAt: now - 3600_000,
    updatedAt: now - 1800_000,
    pinned: true,
    tags: ['指南'],
    remindAt: null,
    repeatRule: null,
    weather: null,
    calendarEventId: null,
  },
  {
    id: 'mock-2',
    title: '买牛奶',
    content: '回家路上顺便买',
    createdAt: now - 7200_000,
    updatedAt: now - 7200_000,
    pinned: false,
    tags: ['生活'],
    remindAt: now + 86400_000, // 明天提醒
    repeatRule: null,
    weather: null,
    calendarEventId: null,
  },
  {
    id: 'mock-3',
    title: '项目设计回顾',
    content:
      'v1.1 定稿要点：分层架构、domain 零依赖、ESLint 强制依赖方向。',
    createdAt: now - 86400_000,
    updatedAt: now - 86400_000,
    pinned: false,
    tags: ['工作', '设计'],
    remindAt: null,
    repeatRule: null,
    weather: null,
    calendarEventId: null,
  },
];
