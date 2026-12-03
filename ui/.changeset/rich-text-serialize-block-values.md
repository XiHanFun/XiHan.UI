---
'@xihan-ui/core': patch
---

**修复** `serializeRichTextHtml` 写块之前先判定块上的取值，与 `renderRichText` 一致。原先它照 TypeScript 类型直接拼串：对齐原样写进 `style="text-align: …"`，标题级别直接拼进标签名，有序列表的 `start` 不转义就写进属性。模型来自 JSON 而没先过 `checkRichTextDocument` 时，`align: 'left; position: fixed'` 会在 `style` 里多出别的声明，`level: '1><img src=x onerror=…><h1'` 与 `start: '2" onclick="…'` 会写出作者没给的元素和事件属性。现在对齐不是 `left`、`center`、`right`、`justify` 时不写，`start` 是整数才写，标题级别不是 1 到 3 的整块跳过。颜色、底色与字号原本就只写判定合法的值，不受影响。
