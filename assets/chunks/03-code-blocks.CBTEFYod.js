import{$t as e,Et as c,Yt as n,ft as r,lt as i,mt as a,st as o,zt as s}from"./framework.DWLs6qZv.js";import{t}from"./dist.BYuMfpA-.js";import{bl as l,f_ as u,p_ as d,s_ as f,vl as p}from"./theme.D5xd6hA_.js";var m=[`innerHTML`],h=`先看这段实现：

\`\`\`typescript
export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}
\`\`\`

两端都夹住，越界的输入不会漏过去。
`,g=a({__name:`03-code-blocks`,setup(a){let g=t(),_=n(g.render(h,{ended:!0}));return(n,a)=>(c(),o(e(l),{blocks:_.value,style:{"inline-size":`100%`}},{default:s(()=>[r(e(p),null,{block:s(({block:n})=>[n.kind===`code`?(c(),o(e(d),{key:0,code:n.source??``,lang:n.lang,complete:n.complete,"line-numbers":``},{default:s(()=>[r(e(u),null,{default:s(()=>[r(e(f))]),_:1})]),_:1},8,[`code`,`lang`,`complete`])):(c(),i(`div`,{key:1,innerHTML:n.html},null,8,m))]),_:1})]),_:1},8,[`blocks`]))}});export{g as default};