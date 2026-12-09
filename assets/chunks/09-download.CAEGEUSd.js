import{Lt as e,Zt as t,at as n,ft as r,lt as i,ut as a,wt as o}from"./framework.DRrn0GJI.js";import{Bp as s,Wh as c,c_ as l,f_ as u,p_ as d,s_ as f,u_ as p,y as m}from"./theme.CRd_AMCz.js";var h=`retry.ts`,g=`export async function retry<T>(run: () => Promise<T>, times = 3): Promise<T> {
  let last: unknown
  for (let i = 0; i < times; i++) {
    try {
      return await run()
    }
    catch (error) {
      last = error
    }
  }
  throw last
}`,_=r({__name:`09-download`,setup(r){return(r,_)=>(o(),n(t(d),{code:g,lang:`typescript`,"file-name":h,complete:``,style:{"inline-size":`100%`}},{default:e(()=>[a(t(p),null,{default:e(()=>[a(t(l)),a(t(s),{data:g,"file-name":h,variant:`ghost`,size:`sm`},{default:e(()=>[a(t(c),{icon:t(m)},null,8,[`icon`]),_[0]||=i(` 下载 `,-1)]),_:1})]),_:1}),a(t(u),null,{default:e(()=>[a(t(f))]),_:1})]),_:1}))}});export{_ as default};