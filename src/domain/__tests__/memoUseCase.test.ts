/**
 * MemoUseCase 自测——聚焦 delete 级联取消闹铃（§验收8：删有提醒备忘→通知取消）。
 *
 * 现状 gap（研研/烁烁 OQ）：memoUseCase.delete 只 repo.delete，不取消闹铃 →
 * 删一条带提醒的备忘后，闹铃仍会按时触发（孤儿通知）。
 *
 * 设计决策（金哥自决，可逆）：delete 先 repo.delete（用户主意图），
 * 再 best-effort alarm.cancelByMemo（cancel 失败不回滚删除——memo 已删，
 * 孤儿通知点击→getById 返回 null→调用方处理"已删除"）。
 *
 * 注：createMemoUseCase(repo, alarm) 注入 alarm——镜像 scheduleReminderUseCase 双依赖模式。
 * 砚砚可后续抽契约套件（Finding E）。
 */
import { MockMemoRepository } from '../../data/mock/MockMemoRepository';
import { MockAlarmService } from '../../data/mock/MockAlarmService';
import { createMemoUseCase } from '../usecases';

describe('MemoUseCase.delete — §验收8 级联取消闹铃', () => {
  it('cancels alarm when deleting a memo with reminder (mock-2)', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createMemoUseCase(repo, alarm);
    const cancelSpy = jest.spyOn(alarm, 'cancelByMemo');

    await uc.delete('mock-2'); // mock-2 有未来 remindAt

    expect(cancelSpy).toHaveBeenCalledWith('mock-2');
    expect(await repo.getById('mock-2')).toBeNull();
  });

  it('also cancels for memo without reminder (always-cancel, no-op if none)', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createMemoUseCase(repo, alarm);
    const cancelSpy = jest.spyOn(alarm, 'cancelByMemo');

    await uc.delete('mock-1'); // mock-1 remindAt=null

    // 始终调 cancelByMemo（幂等 no-op，避免先 getById 探测 remindAt 的额外读 + race）
    expect(cancelSpy).toHaveBeenCalledWith('mock-1');
    expect(await repo.getById('mock-1')).toBeNull();
  });

  it('does not throw if alarm cancel fails (best-effort; memo already deleted)', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createMemoUseCase(repo, alarm);
    jest.spyOn(alarm, 'cancelByMemo').mockRejectedValueOnce(new Error('cancel boom'));

    await expect(uc.delete('mock-2')).resolves.toBeUndefined();
    expect(await repo.getById('mock-2')).toBeNull(); // memo 仍删除（主意图已达成）
  });
});
