import{t as e}from"./react.CbNV8_UV.js";import{n as t}from"./normalize-props.B5IWdlAV.js";import{i as n,o as r,r as i,s as a}from"./alert.DarsaOqj.js";import{t as o}from"./button.CxLtavLh.js";import{t as s}from"./presence.xnjSsXyi.js";var c=e(),l=t(),u=`
.presence-demo-rise {
  --xh-presence-enter-animation: presence-demo-rise-in var(--xh-motion-duration-enter) var(--xh-motion-ease-enter);
  --xh-presence-exit-animation: presence-demo-sink-out var(--xh-motion-duration-exit) var(--xh-motion-ease-exit) forwards;
}

@keyframes presence-demo-rise-in {
  from {
    opacity: 0;
    translate: 0 var(--xh-motion-distance-md);
  }
}

@keyframes presence-demo-sink-out {
  to {
    opacity: 0;
    translate: 0 var(--xh-motion-distance-md);
  }
}
`;function d(){let[e,t]=(0,c.useState)(!1);return(0,l.jsxs)(`div`,{style:{inlineSize:`100%`,display:`grid`,gap:`var(--xh-space-3)`},children:[(0,l.jsx)(`style`,{children:u}),(0,l.jsx)(o,{size:`sm`,style:{justifySelf:`start`},onClick:()=>t(!e),children:e?`收起提示`:`显示提示`}),(0,l.jsx)(s,{className:`presence-demo-rise`,present:e,children:(0,l.jsx)(r,{tone:`info`,children:(0,l.jsxs)(i,{children:[(0,l.jsx)(a,{children:`有 3 条新评论`}),(0,l.jsx)(n,{children:`出现时从下方浮上来，消失时沉回去。`})]})})})]})}export{d as default};