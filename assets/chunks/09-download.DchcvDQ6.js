import{Lt as e,Zt as t,at as n,ft as r,lt as i,ut as a,wt as o}from"./framework.DRrn0GJI.js";import{Uh as s,d_ as c,f_ as l,l_ as u,o_ as d,s_ as f,y as p,zp as m}from"./theme.Bc8xIf8M.js";var h=`retry.ts`,g=`export async function retry<T>(run: () => Promise<T>, times = 3): Promise<T> {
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
}`,_=r({__name:`09-download`,setup(r){return(r,_)=>(o(),n(t(l),{code:g,lang:`typescript`,"file-name":h,complete:``,style:{"inline-size":`100%`}},{default:e(()=>[a(t(u),null,{default:e(()=>[a(t(f)),a(t(m),{data:g,"file-name":h,variant:`ghost`,size:`sm`},{default:e(()=>[a(t(s),{icon:t(p)},null,8,[`icon`]),_[0]||=i(` 下载 `,-1)]),_:1})]),_:1}),a(t(c),null,{default:e(()=>[a(t(d))]),_:1})]),_:1}))}});export{_ as default};