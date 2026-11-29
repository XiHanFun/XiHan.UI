---
'@xihan-ui/react': patch
---

**内部整理** React 运行时里五个文件各自重定义的 `useIsomorphicLayoutEffect` 改为从 `runtime/layout-effect` 导入，`use-machine` 不再转出它。行为不变。
