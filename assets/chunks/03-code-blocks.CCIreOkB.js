import{t}from"./dist.BYuMfpA-.js";import{o,s,t as i}from"./code-view.D0EvcGzZ.js";import{r,t as a}from"./markdown-stream.DWPB6f4Z.js";import{n}from"./normalize-props.BtPvaDhE.js";var e=n(),c=t().render(`先看这段实现：

\`\`\`typescript
export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}
\`\`\`

两端都夹住，越界的输入不会漏过去。
`,{ended:!0});function l(){return e.jsx(r,{blocks:c,style:{inlineSize:`100%`},children:e.jsx(a,{children:({block:t})=>t.kind===`code`?e.jsx(s,{code:t.source??``,lang:t.lang,complete:t.complete,lineNumbers:!0,children:e.jsx(o,{children:e.jsx(i,{})})}):e.jsx(`div`,{dangerouslySetInnerHTML:{__html:t.html}})})})}export{l as default};