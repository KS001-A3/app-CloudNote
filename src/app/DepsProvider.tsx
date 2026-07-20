/**
 * DI 的 React Context 暴露层（§7：UI 通过 React Context 取依赖，不直接 import 实现类）。
 * di.ts 是工厂装配点（import 实现并注入接口，ESLint 不受限）；此文件把装配结果挂到 Context。
 * screens/components 通过 useDeps() 取 memoUseCase 等，不碰 data/integrations（C6）。
 */

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { getDependencies, type AppDependencies } from './di';
import { ensureDemoSeed } from './seed';

const DepsContext = createContext<AppDependencies | null>(null);

export function DepsProvider({ children }: { children: ReactNode }) {
  const deps = getDependencies();
  // 首启 demo 种子（dev-gated + 幂等 + 错误吞，seed.ts）；真实库首启不空。
  // deps 来自 getDependencies() 单例缓存，effect 只跑一次。
  useEffect(() => {
    void ensureDemoSeed(deps.memoUseCase, deps.scheduleReminderUseCase);
  }, [deps.memoUseCase, deps.scheduleReminderUseCase]);
  return <DepsContext.Provider value={deps}>{children}</DepsContext.Provider>;
}

export function useDeps(): AppDependencies {
  const deps = useContext(DepsContext);
  if (!deps) {
    throw new Error('useDeps must be used within <DepsProvider>');
  }
  return deps;
}
