import{p as e,v as t}from"./theme.DbBSKiE5.js";import{n,o as r,r as i}from"./clipboard.O7UcDIot.js";import{i as a,n as o,o as s,s as c,t as l}from"./code-view.D0oyBKRY.js";import{t as u}from"./icon.x0zpzWVU.js";import{n as d}from"./normalize-props.Cb_P5h4X.js";var f=d(),p=`export function createStore(reduce: Reducer, initial: State) {
  let state = initial
  return {
    get: () => state,
    dispatch(action: Action) {
      state = reduce(state, action)
    },
  }
}`,m={"--xh-clipboard-copy-trigger-border":`transparent`,"--xh-clipboard-copy-trigger-border-hover":`transparent`,"--xh-clipboard-copy-trigger-bg":`transparent`,"--xh-clipboard-copy-trigger-h":`var(--xh-control-h-sm)`,"--xh-clipboard-copy-trigger-px":`var(--xh-control-px-sm)`,"--xh-clipboard-copy-trigger-font-size":`var(--xh-text-caption-size)`};function h(){return f.jsxs(c,{code:p,lang:`typescript`,fileName:`store.ts`,complete:!0,style:{inlineSize:`100%`},children:[f.jsxs(a,{children:[f.jsx(o,{}),f.jsx(r,{value:p,timeout:1500,style:m,children:f.jsxs(n,{children:[f.jsxs(i,{children:[f.jsx(u,{icon:t}),` `,`复制`]}),f.jsxs(i,{copied:!0,children:[f.jsx(u,{icon:e}),` `,`已复制`]})]})})]}),f.jsx(s,{children:f.jsx(l,{})})]})}export{h as default};