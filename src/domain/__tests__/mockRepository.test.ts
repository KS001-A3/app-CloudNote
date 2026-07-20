/**
 * MockMemoRepository 契约自测（验证 mock 实现正确，给砚砚契约测试做起点）。
 */
import { MockMemoRepository } from '../../data/mock/MockMemoRepository';

describe('MockMemoRepository', () => {
  it('returns seed memos with pinned first then by updatedAt desc', async () => {
    const repo = new MockMemoRepository();
    const all = await repo.getAll();
    expect(all).toHaveLength(3);
    expect(all[0].pinned).toBe(true);
    expect(all[0].id).toBe('mock-1');
    // 其余按 updatedAt 倒序
    expect(all[1].updatedAt).toBeGreaterThanOrEqual(all[2].updatedAt);
  });

  it('searches across title and content', async () => {
    const repo = new MockMemoRepository();
    const byTitle = await repo.getAll({ search: '牛奶' });
    expect(byTitle).toHaveLength(1);
    expect(byTitle[0].title).toBe('买牛奶');
  });

  it('filters by tag', async () => {
    const repo = new MockMemoRepository();
    const work = await repo.getAll({ tag: '工作' });
    expect(work).toHaveLength(1);
    expect(work[0].title).toBe('项目设计回顾');
  });

  it('save then getById round-trips', async () => {
    const repo = new MockMemoRepository();
    const memo = {
      id: 'test-1',
      title: 'Test',
      content: 'content',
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
    const got = await repo.getById('test-1');
    expect(got?.title).toBe('Test');
  });

  it('delete removes memo', async () => {
    const repo = new MockMemoRepository();
    await repo.delete('mock-1');
    expect(await repo.getById('mock-1')).toBeNull();
  });

  it('getByRemindRange returns only memos with remindAt in window', async () => {
    const repo = new MockMemoRepository();
    const all = await repo.getAll();
    const withReminder = all.find((m) => m.remindAt !== null)!;
    const inRange = await repo.getByRemindRange(
      withReminder.remindAt! - 1,
      withReminder.remindAt! + 1,
    );
    expect(inRange.map((m) => m.id)).toContain(withReminder.id);
    const outOfRange = await repo.getByRemindRange(0, 1);
    expect(outOfRange.map((m) => m.id)).not.toContain(withReminder.id);
  });
});
