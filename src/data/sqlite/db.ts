/**
 * SQLite 数据库管理（v1.1 §4.2 schema / §7 data/sqlite）。
 * expo-sqlite 异步 API（openDatabaseAsync + execAsync/runAsync/getAllAsync/getFirstAsync）。
 *
 * 设计：
 * - 单例：app 全程一个连接，getDatabase() 幂等。
 * - migration 幂等（IF NOT EXISTS），首开自动跑。
 * - 测试隔离：closeDatabase() 关闭单例，下次 getDatabase() 重开；契约测试用构造器注入
 *   独立 :memory: 库（见 ExpoMemoRepository），不走单例。
 *
 * 硬删除、不加软删除字段（§4.2，V1.0 无云同步）；tags 存 JSON，LIKE 查询（>500 条再评估 json_each）。
 */
import * as SQLite from 'expo-sqlite';

export type SQLiteDatabase = SQLite.SQLiteDatabase;

const DB_NAME = 'cloudnote.db';

/** v1.1 §4.2 schema。一次 execAsync 跑完（expo-sqlite/node:sqlite 均支持多语句）。 */
const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS memos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  pinned INTEGER NOT NULL DEFAULT 0,
  remind_at INTEGER,
  repeat_rule TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  weather TEXT,
  calendar_event_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_updated ON memos(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_remind ON memos(remind_at);
`;

/** 在给定连接上跑 migration（幂等）。单例路径与测试注入路径共用，单一真相源。 */
export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(MIGRATION_SQL);
}

let dbInstance: SQLiteDatabase | null = null;

/** 打开（或复用）单例数据库并确保 migration。 */
export async function getDatabase(): Promise<SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
    await migrateDatabase(dbInstance);
  }
  return dbInstance;
}

/** 关闭单例连接（app 退出/测试重置用）。 */
export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.closeAsync();
    dbInstance = null;
  }
}
