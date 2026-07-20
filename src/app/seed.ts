/**
 * Dev-seed：真实库首启 demo 种子数据（宪宪 dev-seed 球；激活方案 A 已定）。
 *
 * 目的：di 切真实 sqlite 后，首启空库会让验收「看到种子」失败——补 3 条种子
 * （对齐 MockMemoRepository 的 demo 集）让真实库首启也有 demo 内容。
 *
 * 设计（避免 DB/闹铃 phantom，Finding A 一致性）：
 * - 幂等：已有数据不重 seed（getAll().length > 0 早退）。
 * - remindAt 单一真相源：种子先以 remindAt=null 存入；对有提醒的（seed-2）
 *   走 scheduleReminderUseCase.execute 排程（cancel→schedule→save）——
 *   保证 DB.remindAt 与已排闹铃一致，不出现「DB 显示有提醒但闹铃未排」的 phantom。
 *
 * 落地要点（宪宪 review 定方案 A）：
 * - ① dev-gate：仅 development 环境 seed（config.env !== 'development' 早退，生产/staging 不 seed）。
 * - ② 错误吞：seed 失败 console.warn + 返回已 seed 数，不抛错（不阻塞 UI 渲染）。
 *
 * 激活（gated，当前未接入）：ensureDemoSeed 不被任何 runtime 路径调用（di 仍 Mock）。
 * 切真实时在 DepsProvider useEffect 调一次（烁烁地盘，③ 接线 gated 于 co-creator UI smoke 验完）。
 */
import { getConfig } from '../config';
import type { Memo } from '../domain/models';
import type {
  MemoUseCase,
  ScheduleReminderUseCase,
} from '../domain/usecases';

/**
 * Demo 种子（对齐 MockMemoRepository.SEED_MEMOS，真实库首启用）。
 * id 用 seed-* 与 Mock 的 mock-* 区分（用户不可见，仅内部分辨数据来源）。
 * 时间相对首启（Date.now()），与 Mock 同策略——保证「明天提醒」始终在未来。
 */
const now = Date.now();
export const SEED_DEMO_MEMOS: Memo[] = [
  {
    id: 'seed-1',
    title: '欢迎使用 CloudNote',
    content: '这是一个轻量备忘录。\n点击右下角按钮新建备忘，左滑可以删除。',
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
    id: 'seed-2',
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
    id: 'seed-3',
    title: '项目设计回顾',
    content: 'v1.1 定稿要点：分层架构、domain 零依赖、ESLint 强制依赖方向。',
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

/**
 * 首启 demo 种子（幂等 + dev-gated + 错误吞）。
 * @returns 实际 seed 条数（0 = 非 dev 环境 / 已有数据 / 全失败；<3 = 部分失败）
 */
export async function ensureDemoSeed(
  memoUc: MemoUseCase,
  schedUc: ScheduleReminderUseCase,
): Promise<number> {
  // ① dev-gate：仅 development seed（宪宪落地要点①；生产/staging 不灌 demo 数据）
  if (getConfig().env !== 'development') return 0;

  let seeded = 0;
  try {
    const existing = await memoUc.getAll();
    if (existing.length > 0) return 0; // 已有数据，不重复 seed

    for (const m of SEED_DEMO_MEMOS) {
      // 先存（remindAt 置空）；有提醒的由 scheduleReminderUseCase 统一设置+排程（单一真相源）
      await memoUc.save({ ...m, remindAt: null });
      if (m.remindAt !== null) {
        await schedUc.execute(m.id, m.remindAt);
      }
      seeded++;
    }
  } catch (e) {
    // ② 错误吞：seed 失败不阻塞 UI 渲染（宪宪落地要点②）；返回已 seed 部分，幂等下次不补
    console.warn('[ensureDemoSeed] seeding failed (partial):', e);
  }
  return seeded;
}
