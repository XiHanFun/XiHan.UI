import{t as e}from"./dist.BiPDfbb9.js";import{n as t,r as n,t as r}from"./markdown-stream.B2m9zZrI.js";import{t as i}from"./react.CoA_Z5ci.js";import{n as a}from"./normalize-props.Cv9O-VM4.js";var o=i(),s=a(),c=`## 增量渲染

每来一批字符只重渲**最后一块**。

前面的块已经冻结，key 不再变化。
`;function l(){let[i,a]=o.useState([]),[l,u]=o.useState(!0);return o.useEffect(()=>{let t=e(),n=0,r=0;function i(){n=Math.min(n+3,c.length);let e=n>=c.length;a(t.render(c.slice(0,n),{ended:e})),u(!e),e||(r=window.setTimeout(i,70))}return i(),()=>{window.clearTimeout(r),t.dispose()}},[]),s.jsxs(n,{blocks:i,streaming:l,announce:`polite`,style:{inlineSize:`100%`},children:[s.jsx(r,{}),s.jsx(t,{})]})}export{l as default};