import{t as e}from"./dist.BiPDfbb9.js";import{o as t,s as n,t as r}from"./code-view.CCjuR1cy.js";import{r as i,t as a}from"./markdown-stream.Tg_aXSsx.js";import{n as o}from"./normalize-props.Bqjcu0Of.js";var s=o(),c=e().render(`先看这段实现：

\`\`\`typescript
export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}
\`\`\`

两端都夹住，越界的输入不会漏过去。
`,{ended:!0});function l(){return s.jsx(i,{blocks:c,style:{inlineSize:`100%`},children:s.jsx(a,{children:({block:e})=>e.kind===`code`?s.jsx(n,{code:e.source??``,lang:e.lang,complete:e.complete,lineNumbers:!0,children:s.jsx(t,{children:s.jsx(r,{})})}):s.jsx(`div`,{dangerouslySetInnerHTML:{__html:e.html}})})})}export{l as default};