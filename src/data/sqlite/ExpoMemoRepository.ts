/**
 * MemoRepository 的 SQLite 实现（v1.1 §4.3 接口 / §4.2 schema / §7 data/sqlite）。
 * 满足 domain/ports MemoRepository 契约——与 MockMemoRepository 行为一致（§13 契约测试各跑一遍）。
 *
 * 行为对齐 Mock：
 * - getAll 排序：pinned 优先，再按 updatedAt 倒序。
 * - search：title/content 大小写不敏感子串。
 * - tag：tags 数组成员精确匹配（LIKE %"tag"% 带引号边界，与 includes 语义一致）。
 * - getByRemindRange：闭区间 [from,to]，排除 null remindAt。
 * - 返回独立副本（外部修改不污染仓库）。
 *
 * 安全：所有值用 ? 参数绑定（§12 验收第7条 SQL 注入串原样存取，不破坏仓库）。
 *
 * 测试：构造器可注入独立 db（契约测试用 :memory:，每 test 隔离）；不注入则懒加载单例。
 */
import { Memo, MemoListOptions, Weather } from '../../domain/models';
import { MemoRepository } from '../../domain/ports';
import { getDatabase, migrateDatabase, type SQLiteDatabase } from './db';

/** 数据库行（snake_case）。pinned=0/1，tags/weather 为 JSON 字符串。 */
interface MemoRow {
  id: string;
  title: string;
  content: string;
  created_at: number;
  updated_at: number;
  pinned: number;
  remind_at: number | null;
  repeat_rule: string | null;
  tags: string;
  weather: string | null;
  calendar_event_id: string | null;
}

function safeParseTags(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map((t) => String(t)) : [];
  } catch {
    return [];
  }
}

/**
 * weather 容错解析——与 safeParseTags 一致（砚砚 review finding #1）。
 * 非法 JSON / 非对象 → null，不让单行损坏整体抛垮 getAll/getById（§12 第7条数据完整性精神）。
 * V1.0 weather 只由代码 JSON.stringify 写入，风险低；防御为未来外部数据源 + 与 tags 一致性。
 */
function safeParseWeather(raw: string | null): Weather | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' ? (v as Weather) : null;
  } catch {
    return null;
  }
}

function rowToMemo(r: MemoRow): Memo {
  return {
    id: r.id,
    title: r.title,
    content: r.content,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    pinned: r.pinned === 1,
    tags: safeParseTags(r.tags),
    remindAt: r.remind_at,
    repeatRule: r.repeat_rule,
    weather: safeParseWeather(r.weather),
    calendarEventId: r.calendar_event_id,
  };
}

export class ExpoMemoRepository implements MemoRepository {
  private readonly explicitDb: SQLiteDatabase | null;
  private openedDb: SQLiteDatabase | null = null;
  private migrated = false;

  /** @param explicitDb 测试注入独立连接（:memory:）；不传则懒加载 app 单例。 */
  constructor(explicitDb?: SQLiteDatabase) {
    this.explicitDb = explicitDb ?? null;
  }

  private async ready(): Promise<SQLiteDatabase> {
    if (!this.openedDb) {
      this.openedDb = this.explicitDb ?? (await getDatabase());
    }
    if (!this.migrated) {
      await migrateDatabase(this.openedDb);
      this.migrated = true;
    }
    return this.openedDb;
  }

  async getAll(opts?: MemoListOptions): Promise<Memo[]> {
    const db = await this.ready();
    const where: string[] = [];
    const params: (string | number | null)[] = [];
    if (opts?.search) {
      const q = `%${opts.search.toLowerCase()}%`;
      where.push('(LOWER(title) LIKE ? OR LOWER(content) LIKE ?)');
      params.push(q, q);
    }
    if (opts?.tag) {
      // 带引号边界：%"tag"% 匹配 JSON 数组成员，与 Array.includes 语义一致
      where.push('tags LIKE ?');
      params.push(`%"${opts.tag}"%`);
    }
    const sql = `SELECT * FROM memos${
      where.length ? ' WHERE ' + where.join(' AND ') : ''
    } ORDER BY pinned DESC, updated_at DESC`;
    const rows = await db.getAllAsync<MemoRow>(sql, ...params);
    return rows.map(rowToMemo);
  }

  async getById(id: string): Promise<Memo | null> {
    const db = await this.ready();
    const row = await db.getFirstAsync<MemoRow>('SELECT * FROM memos WHERE id = ?', id);
    return row ? rowToMemo(row) : null;
  }

  async save(memo: Memo): Promise<void> {
    const db = await this.ready();
    await db.runAsync(
      `INSERT OR REPLACE INTO memos
        (id, title, content, created_at, updated_at, pinned, remind_at, repeat_rule, tags, weather, calendar_event_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      memo.id,
      memo.title,
      memo.content,
      memo.createdAt,
      memo.updatedAt,
      memo.pinned ? 1 : 0,
      memo.remindAt,
      memo.repeatRule,
      JSON.stringify(memo.tags),
      memo.weather ? JSON.stringify(memo.weather) : null,
      memo.calendarEventId,
    );
  }

  async delete(id: string): Promise<void> {
    const db = await this.ready();
    await db.runAsync('DELETE FROM memos WHERE id = ?', id);
  }

  async getByRemindRange(from: number, to: number): Promise<Memo[]> {
    const db = await this.ready();
    const rows = await db.getAllAsync<MemoRow>(
      'SELECT * FROM memos WHERE remind_at IS NOT NULL AND remind_at BETWEEN ? AND ? ORDER BY remind_at ASC',
      from,
      to,
    );
    return rows.map(rowToMemo);
  }
}
