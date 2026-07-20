/**
 * MockMemoRepository 跑 Repository 契约套件（Finding E）。
 * 传空 seed 让每个 test 从空仓库开始（契约约定）。
 *
 * 金哥任务包6 的 ExpoMemoRepository(sqlite) 就位后，
 * 新建 expoRepository.contract.test.ts 调用同一 runMemoRepositoryContract，
 * fake + 真实 各跑一遍即满足 §13 契约测试要求。
 */
import { MockMemoRepository } from '../../data/mock/MockMemoRepository';
import { runMemoRepositoryContract } from './memoRepository.contract';

runMemoRepositoryContract(
  'MockMemoRepository',
  () => new MockMemoRepository([]),
);
