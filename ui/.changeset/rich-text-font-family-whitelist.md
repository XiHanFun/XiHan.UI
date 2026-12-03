---
'@xihan-ui/core': patch
---

**修复** 富文本的字体名改按白名单判定，`serializeRichTextHtml` 写出的 `style` 不会再被字体名带进别的 CSS 声明。原先 `isRichFontFamily` 只拒空串、超长与控制字符，`fontFamily: 'Arial; position: fixed; inset: 0'` 照收，写 HTML 时落成 `<span style="font-family: Arial; position: fixed; inset: 0">`；`renderRichText` 走 `style.setProperty`，不受影响。现在字体名是逗号分隔的字体栈，每一项不空，只含字母、组合记号、数字、空格与 `-`、`_`、`.`、`+`，可以整项包在一对单引号或双引号里；分号、冒号、花括号、圆括号、反斜杠、`/`、`!` 与落单的引号都不认，结尾多一个逗号留下的空项也不认。

模型里的字体名本来就是 CSS 字体栈（如 `SimSun, "Song"`，`<code>` 读成的 `monospace`），所以收紧判定，而不是写出时整串加引号：整串加引号会把字体栈变成一个字体名，把 `monospace` 这类通用族名变成同名字体。判定只有这一处，`checkRichTextDocument` 对这类字体名报 `invalid-value`，`parseRichTextHtml` 读到这类 `font-family` 时丢掉并在 `dropped` 记一条 `style` / `font-family`；`<font face>` 不合法时原先静默丢掉，现在同样记这一条。

升级须知：已存文档里字体名带白名单外字符的（如名字里有括号、撇号），`checkRichTextDocument` 会报出来，写 HTML 与渲染时这一项样式不再写出。
