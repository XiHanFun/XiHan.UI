import{$t as e,Ct as l,Et as n,St as r,Yt as i,ft as a,mt as o,st as s,zt as c}from"./framework.DWLs6qZv.js";import{t}from"./dist.BYuMfpA-.js";import{bl as u,vl as d,yl as f}from"./theme.lm1gK6R1.js";var p=`## 增量渲染

每来一批字符只重渲**最后一块**。

前面的块已经冻结，key 不再变化。
`,m=o({__name:`02-streaming`,setup(o){let m=t(),h=i([]),g=i(!0),_=0,v=0;function y(){_=Math.min(_+3,p.length);let e=_>=p.length;h.value=m.render(p.slice(0,_),{ended:e}),g.value=!e,e||(v=window.setTimeout(y,70))}return l(y),r(()=>{window.clearTimeout(v),m.dispose()}),(l,r)=>(n(),s(e(u),{blocks:h.value,streaming:g.value,announce:`polite`,style:{"inline-size":`100%`}},{default:c(()=>[a(e(d)),a(e(f))]),_:1},8,[`blocks`,`streaming`]))}});export{m as default};