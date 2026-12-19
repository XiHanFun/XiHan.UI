---
'@xihan-ui/core': patch
---

**修复** 富文本解析把对象原型上的名字误当成认识的名字：`<constructor>` 会变成没有级别的标题，`&constructor;` 会显示成一段函数源码，`parseCssColor('constructor')` 返回一个函数，`color: constructor` 也会写进模型。现在标签去掉、文字保留并记进丢弃清单，字符引用原样保留，颜色返回 `undefined`。
