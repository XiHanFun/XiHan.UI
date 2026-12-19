---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** 接了虚拟滚动的 `Transfer` 一搜索或搬运就报「CollectionVirtualizer.count 必须等于…」：React 下整个组件消失，Vue 与 Web Components 的列表不再跟着变。条数取自面板给出的可见条目，总要等面板渲染完才跟上，所以渲染当时不再核对；按方向键或焦点进入列表时条数仍对不上才报错。搜索之后列表同样回到第一条。
