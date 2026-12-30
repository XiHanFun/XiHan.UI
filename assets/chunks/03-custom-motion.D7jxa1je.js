import{i,o,r,s}from"./alert.CG4p6gif.js";import{t}from"./button.jJNhIXHQ.js";import{t as a}from"./presence.Coe5IxSG.js";import{t as e}from"./react.BtYpAJzN.js";import{n}from"./normalize-props.cKvXbzEd.js";var c=e(),l=n(),u=`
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
`;function d(){let[e,n]=c.useState(!1);return l.jsxs(`div`,{style:{inlineSize:`100%`,display:`grid`,gap:`var(--xh-space-3)`},children:[l.jsx(`style`,{children:u}),l.jsx(t,{size:`sm`,style:{justifySelf:`start`},onClick:()=>n(!e),children:e?`收起提示`:`显示提示`}),l.jsx(a,{className:`presence-demo-rise`,present:e,children:l.jsx(o,{tone:`info`,children:l.jsxs(r,{children:[l.jsx(s,{children:`有 3 条新评论`}),l.jsx(i,{children:`出现时从下方浮上来，消失时沉回去。`})]})})})]})}export{d as default};