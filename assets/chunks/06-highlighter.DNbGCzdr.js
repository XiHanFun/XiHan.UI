import{o as e,s as t,t as n}from"./code-view.C1FAnG9V.js";import{n as r}from"./normalize-props.DU-ELhNM.js";var i=r(),a=`# 部署清单
image: xihan/ui:latest
replicas: 2
env:
  - name: MODE
    value: production`,o={highlight(e,t){return t===`yaml`?e.split(/(#[^\n]*)/).filter(e=>e!==``).map(e=>({text:e,kind:e.startsWith(`#`)?`comment`:`plain`})):null}};function s(){return i.jsxs(`div`,{style:{display:`grid`,gap:`12px`},children:[i.jsx(t,{code:a,lang:`yaml`,complete:!0,style:{inlineSize:`100%`},children:i.jsx(e,{children:i.jsx(n,{})})}),i.jsx(t,{code:a,lang:`yaml`,complete:!0,highlighter:o,style:{inlineSize:`100%`},children:i.jsx(e,{children:i.jsx(n,{})})}),i.jsx(t,{code:a,lang:`yaml`,complete:!0,highlighter:null,style:{inlineSize:`100%`},children:i.jsx(e,{children:i.jsx(n,{})})})]})}export{s as default};