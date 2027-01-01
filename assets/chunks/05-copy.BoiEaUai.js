import{$t as e,Et as t,dt as n,ft as r,mt as i,st as a,zt as o}from"./framework.DWLs6qZv.js";import{Wh as s,c_ as c,f_ as l,g_ as u,h_ as d,p,p_ as f,s_ as m,u_ as h,v,y_ as _}from"./theme.lm1gK6R1.js";var g=`export function createStore(reduce: Reducer, initial: State) {
  let state = initial
  return {
    get: () => state,
    dispatch(action: Action) {
      state = reduce(state, action)
    },
  }
}`,y=i({__name:`05-copy`,setup(i){return(i,y)=>(t(),a(e(f),{code:g,lang:`typescript`,"file-name":`store.ts`,complete:``,style:{"inline-size":`100%`}},{default:o(()=>[r(e(h),null,{default:o(()=>[r(e(c)),r(e(_),{value:g,timeout:1500,style:{"--xh-clipboard-copy-trigger-border":`transparent`,"--xh-clipboard-copy-trigger-border-hover":`transparent`,"--xh-clipboard-copy-trigger-bg":`transparent`,"--xh-clipboard-copy-trigger-h":`var(--xh-control-h-sm)`,"--xh-clipboard-copy-trigger-px":`var(--xh-control-px-sm)`,"--xh-clipboard-copy-trigger-font-size":`var(--xh-text-caption-size)`}},{default:o(()=>[r(e(d),null,{default:o(()=>[r(e(u),null,{default:o(()=>[r(e(s),{icon:e(v)},null,8,[`icon`]),y[0]||=n(` 复制`,-1)]),_:1}),r(e(u),{copied:``},{default:o(()=>[r(e(s),{icon:e(p)},null,8,[`icon`]),y[1]||=n(` 已复制`,-1)]),_:1})]),_:1})]),_:1})]),_:1}),r(e(l),null,{default:o(()=>[r(e(m))]),_:1})]),_:1}))}});export{y as default};