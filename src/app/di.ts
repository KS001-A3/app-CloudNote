/**
 * DI 装配点（穷人版 DI，工厂函数，不引框架，共识 C5）。
 * 单一装配点（§7）；UI 通过 React Context 取依赖，不直接 import 实现类。
 *
 * 绑定真实实现：ExpoMemoRepository（expo-sqlite 持久）+ ExpoAlarmService（expo-notifications 真闹铃）。
 * UI/usecase 不碰实现（接口契约不变）。Mock 实现保留在 data/mock 供 UI 测试/并行开发用。
 *
 * dev-seed（src/app/seed.ts ensureDemoSeed）：首启灌 3 条 demo 种子（dev 环境、幂等、错误吞），
 * DepsProvider useEffect 调用——真实库首启不空。生产/staging 不 seed。
 */

import { getConfig, resetConfig } from '../config';
import { AlarmService, MemoRepository } from '../domain/ports';
import {
  createMemoUseCase,
  createScheduleReminderUseCase,
} from '../domain/usecases';
import type {
  MemoUseCase,
  ScheduleReminderUseCase,
} from '../domain/usecases';
import { ExpoMemoRepository } from '../data/sqlite/ExpoMemoRepository';
import { ExpoAlarmService } from '../integrations/alarm/ExpoAlarmService';

export interface AppDependencies {
  config: ReturnType<typeof getConfig>;
  alarmService: AlarmService;
  memoUseCase: MemoUseCase;
  scheduleReminderUseCase: ScheduleReminderUseCase;
}

let cached: AppDependencies | null = null;

export function getDependencies(): AppDependencies {
  if (cached) return cached;

  const config = getConfig();

  // 真实实现：expo-sqlite 持久 + expo-notifications 真闹铃（M1 切真实）。
  const memoRepository: MemoRepository = new ExpoMemoRepository();
  const alarmService: AlarmService = new ExpoAlarmService();

  // alarm 注入 memoUseCase：delete 级联取消闹铃（§验收8）
  const memoUseCase = createMemoUseCase(memoRepository, alarmService);
  const scheduleReminderUseCase = createScheduleReminderUseCase(
    memoRepository,
    alarmService,
  );

  cached = {
    config,
    alarmService,
    memoUseCase,
    scheduleReminderUseCase,
  };
  return cached;
}

/** 测试用：重置依赖缓存（换环境/换实现时，连带清 config 缓存，Finding C）。 */
export function resetDependencies(): void {
  cached = null;
  resetConfig();
}
