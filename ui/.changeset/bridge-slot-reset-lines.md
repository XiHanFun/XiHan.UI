---
'@xihan-ui/styles': patch
---

**调整** 删去 33 份皮肤里 157 行与 Action Control 配方缺省同值的复位赋值（`--xh-action-shadow-rest / -hover / -pressed: none`、`--xh-action-highlight-rest: transparent`，以及形态本就透明时的 `--xh-action-border-rest: transparent`）。这几支槽只写在投影了配方的部件自己身上、Action Control 之间不嵌套，没有祖先会把值传下来，不靠 `@property` 也取值不变。
