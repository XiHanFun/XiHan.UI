import{$t as e,Et as t,ft as n,mt as r,st as i,zt as a}from"./framework.DWLs6qZv.js";import{c_ as o,d_ as s,f_ as c,p_ as l,s_ as u,u_ as d}from"./theme.DKdrP0Xi.js";var f=`export function createTicker(intervalTime: number) {
  let handle = 0
  return {
    start(onTick: () => void) {
      handle = setInterval(onTick, intervalTime)
    },
    stop() {
      clearInterval(handle)
    },
  }
}`,p=r({__name:`01-basic`,setup(r){return(r,p)=>(t(),i(e(l),{code:f,lang:`typescript`,"file-name":`ticker.ts`,complete:``,style:{"inline-size":`100%`}},{default:a(()=>[n(e(d),null,{default:a(()=>[n(e(o)),n(e(s))]),_:1}),n(e(c),null,{default:a(()=>[n(e(u))]),_:1})]),_:1}))}});export{p as default};