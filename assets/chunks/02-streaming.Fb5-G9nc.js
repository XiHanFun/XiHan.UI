import{t}from"./dist.BYuMfpA-.js";import{n,r,t as e}from"./markdown-stream.BRdDsO_P.js";import{t as i}from"./react.BtYpAJzN.js";import{n as a}from"./normalize-props.tQ8GPQK6.js";var o=i(),s=a(),c=`## 增量渲染

每来一批字符只重渲**最后一块**。

前面的块已经冻结，key 不再变化。
`;function l(){let[i,a]=o.useState([]),[l,u]=o.useState(!0);return o.useEffect(()=>{let n=t(),r=0,e=0;function i(){r=Math.min(r+3,c.length);let t=r>=c.length;a(n.render(c.slice(0,r),{ended:t})),u(!t),t||(e=window.setTimeout(i,70))}return i(),()=>{window.clearTimeout(e),n.dispose()}},[]),s.jsxs(r,{blocks:i,streaming:l,announce:`polite`,style:{inlineSize:`100%`},children:[s.jsx(e,{}),s.jsx(n,{})]})}export{l as default};