import{y as e}from"./theme.Cxf2OSdr.js";import{i as t,n,o as r,s as i,t as a}from"./code-view.Bb4ocnJl.js";import{t as o}from"./download-trigger.Czxop0LP.js";import{t as s}from"./icon.DDH8WHqR.js";import{n as c}from"./normalize-props.CaUcPjkD.js";var l=c(),u=`retry.ts`,d=`export async function retry<T>(run: () => Promise<T>, times = 3): Promise<T> {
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
}`;function f(){return l.jsxs(i,{code:d,lang:`typescript`,fileName:u,complete:!0,style:{inlineSize:`100%`},children:[l.jsxs(t,{children:[l.jsx(n,{}),l.jsxs(o,{data:d,fileName:u,variant:`ghost`,size:`sm`,children:[l.jsx(s,{icon:e}),` `,`下载`]})]}),l.jsx(r,{children:l.jsx(a,{})})]})}export{f as default};