/**
 * MockAlarmService 单测（前端并行开发用 mock 的行为正确性）。
 *
 * 为什么不是契约套件（砚砚评估，对宪宪"AlarmService 契约套件"提议的 push back）：
 * Repository 契约套件有效，是因为 mock 与 sqlite 实现行为完全对齐 + sqlite 跑真实引擎。
 * 但 AlarmService 的 Mock 是**单 pending 简化**（schedule 覆盖 pending、cancelByMemo 按单值匹配），
 * 与 ExpoAlarmService 的多通知系统（getAllScheduled 过滤、lastNotificationResponse 语义）行为不对齐——
 * 强抽 runAlarmServiceContract(fake+真实各跑) 会让 Mock 在"多通知/getPendingResponse 语义"用例失败。
 * 故 Mock 的价值是前端 UI 流程接线验证（onNotificationTap/simulateTap），不是行为一致性。
 * Expo 真实行为靠 ExpoAlarmService 单测（编排）+ docs/testing 闹铃真机方案（准时性/触发）。
 *
 * 本单测覆盖 Mock 自身行为正确性（前端开发依赖）。
 */
import { MockAlarmService } from '../MockAlarmService';

describe('MockAlarmService', () => {
  // Mock 的 schedule/cancelByMemo/requestPermission 都 console.log；静音保持输出干净。
  let logSpy: jest.SpyInstance;
  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => {
    logSpy.mockRestore();
  });

  describe('schedule / pending', () => {
    it('schedule 返回 notificationId 字符串并设 pending', async () => {
      const svc = new MockAlarmService();
      const id = await svc.schedule('m1', 1000, '标题', '正文');
      expect(typeof id).toBe('string');
      expect(await svc.getPendingResponse()).toEqual({ memoId: 'm1' });
    });

    it('多次 schedule 后 pending 为最后一次（Mock 简化：单 pending，非完整多通知系统）', async () => {
      const svc = new MockAlarmService();
      await svc.schedule('m1', 1000, 't1');
      await svc.schedule('m2', 2000, 't2');
      // 这是 Mock 的有意简化，不是 bug——前端单提醒流程够用；多通知行为见 ExpoAlarmService + 真机方案
      expect(await svc.getPendingResponse()).toEqual({ memoId: 'm2' });
    });
  });

  describe('cancelByMemo', () => {
    it('匹配当前 pending 则清空', async () => {
      const svc = new MockAlarmService();
      await svc.schedule('m1', 1000, 't1');
      await svc.cancelByMemo('m1');
      expect(await svc.getPendingResponse()).toBeNull();
    });

    it('不匹配则 pending 不变', async () => {
      const svc = new MockAlarmService();
      await svc.schedule('m1', 1000, 't1');
      await svc.cancelByMemo('other');
      expect(await svc.getPendingResponse()).toEqual({ memoId: 'm1' });
    });
  });

  describe('permission', () => {
    it('requestPermission / ensurePermission 恒返回 true（mock）', async () => {
      const svc = new MockAlarmService();
      expect(await svc.requestPermission()).toBe(true);
      expect(await svc.ensurePermission()).toBe(true);
    });
  });

  describe('onNotificationTap / simulateTap', () => {
    it('注册回调，simulateTap 触发，退订后不再触发', () => {
      const svc = new MockAlarmService();
      const cb = jest.fn();
      const unsub = svc.onNotificationTap(cb);

      svc.simulateTap('m1');
      expect(cb).toHaveBeenCalledWith('m1');

      unsub();
      cb.mockClear();
      svc.simulateTap('m2');
      expect(cb).not.toHaveBeenCalled();
    });

    it('多回调各自独立退订', () => {
      const svc = new MockAlarmService();
      const cb1 = jest.fn();
      const cb2 = jest.fn();
      const unsub1 = svc.onNotificationTap(cb1);
      svc.onNotificationTap(cb2);

      svc.simulateTap('m1');
      expect(cb1).toHaveBeenCalledWith('m1');
      expect(cb2).toHaveBeenCalledWith('m1');

      unsub1();
      cb1.mockClear();
      cb2.mockClear();
      svc.simulateTap('m2');
      expect(cb1).not.toHaveBeenCalled();
      expect(cb2).toHaveBeenCalledWith('m2');
    });
  });
});
