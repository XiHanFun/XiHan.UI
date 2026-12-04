import{Lt as e,Zt as t,at as n,ft as r,lt as i,ut as a,wt as o}from"./framework.DRrn0GJI.js";import{Wh as s,c_ as c,f_ as l,g_ as u,h_ as d,p as f,p_ as p,s_ as m,u_ as h,v as g,y_ as _}from"./theme.Bf8YAx1I.js";var v=`export function createStore(reduce: Reducer, initial: State) {
  let state = initial
  return {
    get: () => state,
    dispatch(action: Action) {
      state = reduce(state, action)
    },
  }
}`,y=r({__name:`05-copy`,setup(r){return(r,y)=>(o(),n(t(p),{code:v,lang:`typescript`,"file-name":`store.ts`,complete:``,style:{"inline-size":`100%`}},{default:e(()=>[a(t(h),null,{default:e(()=>[a(t(c)),a(t(_),{value:v,timeout:1500,style:{"--xh-clipboard-copy-trigger-border":`transparent`,"--xh-clipboard-copy-trigger-border-hover":`transparent`,"--xh-clipboard-copy-trigger-bg":`transparent`,"--xh-clipboard-copy-trigger-h":`var(--xh-control-h-sm)`,"--xh-clipboard-copy-trigger-px":`var(--xh-control-px-sm)`,"--xh-clipboard-copy-trigger-font-size":`var(--xh-text-caption-size)`}},{default:e(()=>[a(t(d),null,{default:e(()=>[a(t(u),null,{default:e(()=>[a(t(s),{icon:t(g)},null,8,[`icon`]),y[0]||=i(` 复制`,-1)]),_:1}),a(t(u),{copied:``},{default:e(()=>[a(t(s),{icon:t(f)},null,8,[`icon`]),y[1]||=i(` 已复制`,-1)]),_:1})]),_:1})]),_:1})]),_:1}),a(t(l),null,{default:e(()=>[a(t(m))]),_:1})]),_:1}))}});export{y as default};