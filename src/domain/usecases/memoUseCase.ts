/**
 * 备忘 CRUD 用例（D1 折中：按聚合组织）。
 * store 不直接调 Repository（D2）；usecase 返回结果，screen 调用后显式刷新 store。
 *
 * delete 级联取消闹铃（§验收8：删有提醒备忘→通知取消）。alarm 注入——镜像
 * scheduleReminderUseCase 双依赖模式（repo + alarm）。delete 是聚合清理（memo 的闹铃
 * 属 memo 聚合，删聚合须清理其闹铃），非独立编排，故留在 memoUseCase 而非另抽 usecase。
 */

import { Memo, MemoListOptions } from '../models';
import { AlarmService, MemoRepository } from '../ports';

export interface MemoUseCase {
  getAll(opts?: MemoListOptions): Promise<Memo[]>;
  getById(id: string): Promise<Memo | null>;
  save(memo: Memo): Promise<Memo>;
  delete(id: string): Promise<void>;
}

export function createMemoUseCase(
  repo: MemoRepository,
  alarm: AlarmService,
): MemoUseCase {
  return {
    async getAll(opts?: MemoListOptions): Promise<Memo[]> {
      return repo.getAll(opts);
    },
    async getById(id: string): Promise<Memo | null> {
      return repo.getById(id);
    },
    async save(memo: Memo): Promise<Memo> {
      await repo.save(memo);
      return memo;
    },
    async delete(id: string): Promise<void> {
      // 先删备忘（用户主意图）；再 best-effort 级联取消闹铃（§验收8）。
      // 始终调 cancelByMemo（幂等 no-op：无闹铃时查不到不取消，省去先 getById 探测
      // remindAt 的额外读 + 删-探 race）。cancel 失败不回滚删除——memo 已删，
      // 孤儿通知点击→getById 返回 null→调用方处理"已删除"。
      await repo.delete(id);
      await alarm.cancelByMemo(id).catch(() => {
        // 闹铃取消失败：memo 已删，吞错避免回滚删除（用户意图已达成）
      });
    },
  };
}
