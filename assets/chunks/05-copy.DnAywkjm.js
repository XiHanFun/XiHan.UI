import{p,v as l}from"./theme.BHRVmnrg.js";import{n,o,r}from"./clipboard.nQcKej6e.js";import{i,n as a,o as c,s,t}from"./code-view.9f-4v3L-.js";import{t as u}from"./icon.CHIqHjb6.js";import{n as d}from"./normalize-props.D8XowaQV.js";var f=d(),e=`export function createStore(reduce: Reducer, initial: State) {
  let state = initial
  return {
    get: () => state,
    dispatch(action: Action) {
      state = reduce(state, action)
    },
  }
}`,m={"--xh-clipboard-copy-trigger-border":`transparent`,"--xh-clipboard-copy-trigger-border-hover":`transparent`,"--xh-clipboard-copy-trigger-bg":`transparent`,"--xh-clipboard-copy-trigger-h":`var(--xh-control-h-sm)`,"--xh-clipboard-copy-trigger-px":`var(--xh-control-px-sm)`,"--xh-clipboard-copy-trigger-font-size":`var(--xh-text-caption-size)`};function h(){return f.jsxs(s,{code:e,lang:`typescript`,fileName:`store.ts`,complete:!0,style:{inlineSize:`100%`},children:[f.jsxs(i,{children:[f.jsx(a,{}),f.jsx(o,{value:e,timeout:1500,style:m,children:f.jsxs(n,{children:[f.jsxs(r,{children:[f.jsx(u,{icon:l}),` `,`复制`]}),f.jsxs(r,{copied:!0,children:[f.jsx(u,{icon:p}),` `,`已复制`]})]})})]}),f.jsx(c,{children:f.jsx(t,{})})]})}export{h as default};