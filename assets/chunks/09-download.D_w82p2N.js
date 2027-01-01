import{$t as e,Et as t,dt as n,ft as r,mt as i,st as a,zt as o}from"./framework.DWLs6qZv.js";import{Bp as s,Wh as c,c_ as l,f_ as u,p_ as d,s_ as f,u_ as p,y as m}from"./theme.BHRVmnrg.js";var h=`retry.ts`,g=`export async function retry<T>(run: () => Promise<T>, times = 3): Promise<T> {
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
}`,_=i({__name:`09-download`,setup(i){return(i,_)=>(t(),a(e(d),{code:g,lang:`typescript`,"file-name":h,complete:``,style:{"inline-size":`100%`}},{default:o(()=>[r(e(p),null,{default:o(()=>[r(e(l)),r(e(s),{data:g,"file-name":h,variant:`ghost`,size:`sm`},{default:o(()=>[r(e(c),{icon:e(m)},null,8,[`icon`]),_[0]||=n(` 下载 `,-1)]),_:1})]),_:1}),r(e(u),null,{default:o(()=>[r(e(f))]),_:1})]),_:1}))}});export{_ as default};