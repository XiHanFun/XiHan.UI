---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修复** `ExpressionInput` 绑定值（Vue 的 `v-model:value`、React 的 `value` + `onValueChange`）时打字不弹补全：补全原来按宿主写回之前的旧值取光标处的名字，现在等写回后再取，宿主改写或没收下这次输入时按它留下的值取。
