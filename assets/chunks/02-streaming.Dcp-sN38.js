import{Lt as e,Zt as t,at as n,bt as r,ft as i,qt as a,ut as o,wt as s,xt as c}from"./framework.yLvrKbVd.js";import{t as l}from"./dist.BiPDfbb9.js";import{bl as u,vl as d,yl as f}from"./theme.DQ-FYeFQ.js";var p=`## 增量渲染

每来一批字符只重渲**最后一块**。

前面的块已经冻结，key 不再变化。
`,m=i({__name:`02-streaming`,setup(i){let m=l(),h=a([]),g=a(!0),_=0,v=0;function y(){_=Math.min(_+3,p.length);let e=_>=p.length;h.value=m.render(p.slice(0,_),{ended:e}),g.value=!e,e||(v=window.setTimeout(y,70))}return c(y),r(()=>{window.clearTimeout(v),m.dispose()}),(r,i)=>(s(),n(t(u),{blocks:h.value,streaming:g.value,announce:`polite`,style:{"inline-size":`100%`}},{default:e(()=>[o(t(d)),o(t(f))]),_:1},8,[`blocks`,`streaming`]))}});export{m as default};