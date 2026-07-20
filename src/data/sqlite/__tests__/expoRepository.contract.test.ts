/**
 * ExpoMemoRepository(sqlite) 跑 Repository 契约套件（§13：fake + 真实实现各跑一遍）。
 * 砚砚 mockRepository.contract.test.ts 的真实现对应物。
 *
 * 测试引擎：用 node:sqlite（Node 24 内置真 SQLite）桥接 expo-sqlite 的 async API。
 *   —— 即我的真实 SQL 跑在真实 SQLite 上，不是测我自己的 fake。强证据。
 *   node:sqlite DatabaseSync 是同步的；mock 把 execAsync/runAsync/getAllAsync/getFirstAsync
 *   包成 Promise，签名对齐 expo-sqlite（变长参数绑定）。
 *
 * 隔离：每个 createRepo() 调 openDatabaseSync(':memory:') 开全新内存库 → 每 test 独立。
 */
import * as SQLite from 'expo-sqlite';
import { ExpoMemoRepository } from '../ExpoMemoRepository';
import { runMemoRepositoryContract } from '../../../domain/__tests__/memoRepository.contract';
import type { Memo } from '../../../domain/models';

jest.mock('expo-sqlite', () => {
  // node:sqlite 真引擎（Node 24+）。jest.mock 工厂内只能用 require（不能用 import）。
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DatabaseSync } = require('node:sqlite');

  function wrap(real: InstanceType<typeof DatabaseSync>) {
    return {
      databasePath: ':memory:',
      execAsync: (source: string) => Promise.resolve(real.exec(source)),
      runAsync: (source: string, ...params: unknown[]) =>
        Promise.resolve(real.prepare(source).run(...params)),
      getAllAsync: (source: string, ...params: unknown[]) =>
        Promise.resolve(real.prepare(source).all(...params)),
      getFirstAsync: (source: string, ...params: unknown[]) =>
        Promise.resolve(real.prepare(source).get(...params) ?? null),
      closeAsync: () => Promise.resolve(real.close()),
    };
  }

  return {
    openDatabaseAsync: (name?: string) =>
      Promise.resolve(wrap(new DatabaseSync(name || ':memory:'))),
    openDatabaseSync: (name?: string) =>
      wrap(new DatabaseSync(name || ':memory:')),
  };
});

runMemoRepositoryContract('ExpoMemoRepository', () => {
  // 每 test 全新 :memory: 库（注入到 repo，不走 app 单例）
  const db = SQLite.openDatabaseSync(':memory:');
  return new ExpoMemoRepository(db);
});

// ExpoMemoRepository 实现层额外健壮性（非共享契约，sqlite 特有）
describe('ExpoMemoRepository 额外健壮性', () => {
  it('weather 字段非法 JSON 时不抛，返回 null（砚砚 finding #1）', async () => {
    const db = SQLite.openDatabaseSync(':memory:');
    const repo = new ExpoMemoRepository(db);
    const memo: Memo = {
      id: 'x',
      title: 't',
      content: 'c',
      createdAt: 1,
      updatedAt: 1,
      pinned: false,
      tags: [],
      remindAt: null,
      repeatRule: null,
      weather: null,
      calendarEventId: null,
    };
    await repo.save(memo);
    // 篡改 weather 为非法 JSON（模拟未来外部数据源写入损坏）
    await db.runAsync('UPDATE memos SET weather = ? WHERE id = ?', '{not valid', 'x');

    const got = await repo.getById('x');
    expect(got?.weather).toBeNull(); // 不抛，降级 null
    const all = await repo.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].weather).toBeNull();
  });
});
