import{i as e,o as t,r as n,s as r}from"./alert.CZ7lER-a.js";import{t as i}from"./button.DVu2lX1M.js";import{t as a}from"./presence.DetiTbJL.js";import{t as o}from"./react.CoA_Z5ci.js";import{n as s}from"./normalize-props.DU-ELhNM.js";var c=o(),l=s(),u=`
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
`;function d(){let[o,s]=c.useState(!1);return l.jsxs(`div`,{style:{inlineSize:`100%`,display:`grid`,gap:`var(--xh-space-3)`},children:[l.jsx(`style`,{children:u}),l.jsx(i,{size:`sm`,style:{justifySelf:`start`},onClick:()=>s(!o),children:o?`收起提示`:`显示提示`}),l.jsx(a,{className:`presence-demo-rise`,present:o,children:l.jsx(t,{tone:`info`,children:l.jsxs(n,{children:[l.jsx(r,{children:`有 3 条新评论`}),l.jsx(e,{children:`出现时从下方浮上来，消失时沉回去。`})]})})})]})}export{d as default};