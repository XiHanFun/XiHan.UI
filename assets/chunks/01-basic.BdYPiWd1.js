import{Lt as e,Zt as t,at as n,ft as r,ut as i,wt as a}from"./framework.DRrn0GJI.js";import{c_ as o,d_ as s,f_ as c,p_ as l,s_ as u,u_ as d}from"./theme.CrkZH6TN.js";var f=`export function createTicker(intervalTime: number) {
  let handle = 0
  return {
    start(onTick: () => void) {
      handle = setInterval(onTick, intervalTime)
    },
    stop() {
      clearInterval(handle)
    },
  }
}`,p=r({__name:`01-basic`,setup(r){return(r,p)=>(a(),n(t(l),{code:f,lang:`typescript`,"file-name":`ticker.ts`,complete:``,style:{"inline-size":`100%`}},{default:e(()=>[i(t(d),null,{default:e(()=>[i(t(o)),i(t(s))]),_:1}),i(t(c),null,{default:e(()=>[i(t(u))]),_:1})]),_:1}))}});export{p as default};