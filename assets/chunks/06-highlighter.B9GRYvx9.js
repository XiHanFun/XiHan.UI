import{o,s,t}from"./code-view.D0EvcGzZ.js";import{n}from"./normalize-props.BtPvaDhE.js";var i=n(),a=`# 部署清单
image: xihan/ui:latest
replicas: 2
env:
  - name: MODE
    value: production`,e={highlight(o,s){return s===`yaml`?o.split(/(#[^\n]*)/).filter(o=>o!==``).map(o=>({text:o,kind:o.startsWith(`#`)?`comment`:`plain`})):null}};function r(){return i.jsxs(`div`,{style:{display:`grid`,gap:`12px`},children:[i.jsx(s,{code:a,lang:`yaml`,complete:!0,style:{inlineSize:`100%`},children:i.jsx(o,{children:i.jsx(t,{})})}),i.jsx(s,{code:a,lang:`yaml`,complete:!0,highlighter:e,style:{inlineSize:`100%`},children:i.jsx(o,{children:i.jsx(t,{})})}),i.jsx(s,{code:a,lang:`yaml`,complete:!0,highlighter:null,style:{inlineSize:`100%`},children:i.jsx(o,{children:i.jsx(t,{})})})]})}export{r as default};