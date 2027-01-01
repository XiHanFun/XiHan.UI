import{$t as e,Et as t,Kt as n,ft as r,lt as i,mt as a,ot as o,rn as s,tt as c,zt as l}from"./framework.DWLs6qZv.js";import{f_ as u,p_ as d,s_ as f}from"./theme.BHRVmnrg.js";var p={"data-demo-output":``},m=`export function createQueue<T>(limit: number) {
  const pending: T[] = []

  function push(item: T) {
    if (pending.length >= limit) {
      pending.shift()
    }
    pending.push(item)
  }

  function drain(handle: (item: T) => void) {
    while (pending.length > 0) {
      handle(pending.shift()!)
    }
  }

  return { push, drain }
}`,h=a({__name:`10-block-folding`,setup(a){let h=n([11]);return(n,a)=>(t(),i(c,null,[r(e(d),{folded:h.value,"onUpdate:folded":a[0]||=e=>h.value=e,code:m,lang:`typescript`,complete:``,"line-numbers":``,"block-folding":``,style:{"inline-size":`100%`}},{default:l(()=>[r(e(u),null,{default:l(()=>[r(e(f))]),_:1})]),_:1},8,[`folded`]),o(`span`,p,`折叠着的块头：`+s(h.value.length>0?h.value.join(`、`):`无`),1)],64))}});export{h as default};