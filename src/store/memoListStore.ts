/**
 * 备忘列表 UI 视图状态（zustand）。
 * D2 合规：store 只持 UI 视图状态 + setter，业务操作走 usecase——store 不直接调 Repository。
 * screen 调 usecase 拿结果后显式刷新 store（setMemos），不引事件总线（YAGNI）。
 */

import { create } from 'zustand';
import type { Memo } from '@/domain/models';

interface MemoListState {
  memos: Memo[];
  loading: boolean; // 初值 true，避免首帧闪空状态
  search: string;
  setSearch: (search: string) => void;
  setMemos: (memos: Memo[]) => void;
  setLoading: (loading: boolean) => void;
}

export const useMemoListStore = create<MemoListState>((set) => ({
  memos: [],
  loading: true,
  search: '',
  setSearch: (search) => set({ search }),
  setMemos: (memos) => set({ memos }),
  setLoading: (loading) => set({ loading }),
}));
