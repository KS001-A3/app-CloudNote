/**
 * MemoRepository 契约测试套件（§13：一组用例，fake + 真实实现各跑一遍）。
 *
 * 用法：在具体实现的 test 文件里调用
 *   runMemoRepositoryContract('MockMemoRepository', () => new MockMemoRepository([]));
 *
 * - fake:   MockMemoRepository（前端并行开发 + 单测，传空 seed）
 * - 真实:   ExpoMemoRepository（sqlite，金哥任务包6；就位后加一个 .test.ts 跑同一套件）
 *
 * 契约保证：换实现不换行为。任何实现跑通此套件即满足 Repository 接口语义。
 * 约定：createRepo 必须返回【空仓库】（无种子数据），每个 test 隔离。
 *
 * 含 §12 验收第7条数据完整性边界（超长/空/emoji/SQL 注入串）。
 */
import { Memo } from '../models';
import { MemoRepository } from '../ports';

/** 构造一个干净的空 repo 实例（每个 test 隔离）。 */
export type RepoFactory = () => MemoRepository;

let counter = 0;
/** 构造一个最小合法 memo，可覆盖部分字段。id 自动唯一。 */
function makeMemo(overrides: Partial<Memo> = {}): Memo {
  counter += 1;
  return {
    id: `m-${counter}`,
    title: 'title',
    content: 'content',
    createdAt: 1000,
    updatedAt: 1000,
    pinned: false,
    tags: [],
    remindAt: null,
    repeatRule: null,
    weather: null,
    calendarEventId: null,
    ...overrides,
  };
}

export function runMemoRepositoryContract(
  name: string,
  createRepo: RepoFactory,
): void {
  describe(`${name} 契约`, () => {
    // ── CRUD 基础 ──────────────────────────────────────────
    it('getAll 空仓库返回空数组', async () => {
      const repo = createRepo();
      expect(await repo.getAll()).toEqual([]);
    });

    it('save 新 memo 后 getById 取回，字段一致', async () => {
      const repo = createRepo();
      const memo = makeMemo({ title: 'Hello', tags: ['x'] });
      await repo.save(memo);
      const got = await repo.getById(memo.id);
      expect(got).toEqual(memo);
    });

    it('save 同 id 覆盖更新', async () => {
      const repo = createRepo();
      await repo.save(makeMemo({ id: 'a', title: 'old' }));
      await repo.save(makeMemo({ id: 'a', title: 'new', updatedAt: 2000 }));
      const got = await repo.getById('a');
      expect(got?.title).toBe('new');
      expect(got?.updatedAt).toBe(2000);
    });

    it('getById 不存在返回 null', async () => {
      const repo = createRepo();
      expect(await repo.getById('nope')).toBeNull();
    });

    it('delete 存在的 memo 后取不回', async () => {
      const repo = createRepo();
      await repo.save(makeMemo({ id: 'a' }));
      await repo.delete('a');
      expect(await repo.getById('a')).toBeNull();
    });

    it('delete 不存在的 id 不抛错（幂等）', async () => {
      const repo = createRepo();
      await expect(repo.delete('nope')).resolves.toBeUndefined();
    });

    // ── 查询：排序（当前契约：pinned 优先 + updatedAt 倒序） ──
    it('getAll 排序：pinned 优先，再按 updatedAt 倒序', async () => {
      const repo = createRepo();
      await repo.save(makeMemo({ id: 'a', updatedAt: 100, pinned: false }));
      await repo.save(makeMemo({ id: 'b', updatedAt: 300, pinned: true }));
      await repo.save(makeMemo({ id: 'c', updatedAt: 200, pinned: false }));
      const all = await repo.getAll();
      expect(all.map((m) => m.id)).toEqual(['b', 'c', 'a']);
    });

    it('getAll search 跨 title 与 content，大小写不敏感', async () => {
      const repo = createRepo();
      await repo.save(makeMemo({ id: 'a', title: 'Buy Milk', content: 'x' }));
      await repo.save(
        makeMemo({ id: 'b', title: 'x', content: 'oat milk here' }),
      );
      await repo.save(makeMemo({ id: 'c', title: 'y', content: 'y' }));
      const hit = await repo.getAll({ search: 'milk' });
      expect(hit.map((m) => m.id).sort()).toEqual(['a', 'b']);
    });

    it('getAll tag 过滤', async () => {
      const repo = createRepo();
      await repo.save(makeMemo({ id: 'a', tags: ['work'] }));
      await repo.save(makeMemo({ id: 'b', tags: ['life'] }));
      const hit = await repo.getAll({ tag: 'work' });
      expect(hit.map((m) => m.id)).toEqual(['a']);
    });

    // ── getByRemindRange ──────────────────────────────────
    it('getByRemindRange 闭区间 [from,to]，排除 null remindAt', async () => {
      const repo = createRepo();
      await repo.save(makeMemo({ id: 'a', remindAt: 100 }));
      await repo.save(makeMemo({ id: 'b', remindAt: 200 }));
      await repo.save(makeMemo({ id: 'c', remindAt: null }));
      const r = await repo.getByRemindRange(100, 200);
      expect(r.map((m) => m.id).sort()).toEqual(['a', 'b']);
      // 边界值纳入（闭区间）
      const r2 = await repo.getByRemindRange(100, 100);
      expect(r2.map((m) => m.id)).toEqual(['a']);
    });

    // ── 数据完整性边界（§12 验收第7条） ───────────────────
    it('存取空 title/content', async () => {
      const repo = createRepo();
      await repo.save(makeMemo({ id: 'a', title: '', content: '' }));
      const got = await repo.getById('a');
      expect(got?.title).toBe('');
      expect(got?.content).toBe('');
    });

    it('存取 emoji / 中文混排 content', async () => {
      const repo = createRepo();
      const text = '🐱📝✨ 中文 emoji 混排';
      await repo.save(makeMemo({ id: 'a', content: text }));
      const got = await repo.getById('a');
      expect(got?.content).toBe(text);
    });

    it('存取超长 content（不截断）', async () => {
      const repo = createRepo();
      const long = 'x'.repeat(100_000);
      await repo.save(makeMemo({ id: 'a', content: long }));
      const got = await repo.getById('a');
      expect(got?.content.length).toBe(100_000);
    });

    it('存取特殊字符 / SQL 注入串（原样存取，不破坏仓库）', async () => {
      const repo = createRepo();
      const evil = `'); DROP TABLE memos;-- <>"&\n\t`;
      await repo.save(makeMemo({ id: 'a', title: evil, content: evil }));
      const got = await repo.getById('a');
      expect(got?.title).toBe(evil);
      expect(got?.content).toBe(evil);
      // 仓库仍可用
      expect((await repo.getAll()).length).toBeGreaterThan(0);
    });

    // ── 不变性：返回副本，外部修改不污染仓库 ──────────────
    it('getById 返回独立副本，外部修改不污染仓库', async () => {
      const repo = createRepo();
      await repo.save(makeMemo({ id: 'a', title: 'orig' }));
      const got = await repo.getById('a');
      got!.title = 'mutated';
      const again = await repo.getById('a');
      expect(again?.title).toBe('orig');
    });
  });
}
