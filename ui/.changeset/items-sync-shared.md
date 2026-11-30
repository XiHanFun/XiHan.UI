---
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
---

**内部整理** 组合框与提及的候选集合合并上报（同一拍里进出的候选只给机器送一个 `ITEMS.SYNC`）两端各两份逐行相同，收进各自 runtime 的 `createItemsSync` / `useItemsSync`。各端的合并时机照旧：Vue 等 `nextTick`，React 合到下一个微任务，Web Components 随每次接线报一次。行为不变。
