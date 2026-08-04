import { create } from 'zustand'

// 全站交互状态：当前展开的条目 / 悬停的条目 / 是否已进入
interface StoreState {
  active: string | null // 当前展开的条目 id（null = 总览）
  hovered: string | null // 悬停的条目 id
  entered: boolean // 是否已通过入场
  setActive: (id: string | null) => void
  setHovered: (id: string | null) => void
  enter: () => void
}

export const useStore = create<StoreState>((set) => ({
  active: null,
  hovered: null,
  entered: false,
  setActive: (id) => set({ active: id }),
  setHovered: (id) => set({ hovered: id }),
  enter: () => set({ entered: true }),
}))

// 开发期调试钩子
declare global {
  interface Window {
    __store?: typeof useStore
  }
}
if (import.meta.env.DEV) window.__store = useStore
