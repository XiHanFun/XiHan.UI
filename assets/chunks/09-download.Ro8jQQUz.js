import{y as e}from"./theme.BHRVmnrg.js";import{i,n,o,s,t}from"./code-view.9f-4v3L-.js";import{t as r}from"./download-trigger.CPu7BAJT.js";import{t as a}from"./icon.CHIqHjb6.js";import{n as c}from"./normalize-props.D8XowaQV.js";var l=c(),u=`retry.ts`,d=`export async function retry<T>(run: () => Promise<T>, times = 3): Promise<T> {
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
}`;function f(){return l.jsxs(s,{code:d,lang:`typescript`,fileName:u,complete:!0,style:{inlineSize:`100%`},children:[l.jsxs(i,{children:[l.jsx(n,{}),l.jsxs(r,{data:d,fileName:u,variant:`ghost`,size:`sm`,children:[l.jsx(a,{icon:e}),` `,`下载`]})]}),l.jsx(o,{children:l.jsx(t,{})})]})}export{f as default};