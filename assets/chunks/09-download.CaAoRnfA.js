import{y as e}from"./theme.BI0N0xo8.js";import{i as t,n,o as r,s as i,t as a}from"./code-view.C1FAnG9V.js";import{t as o}from"./download-trigger.DG6s6p31.js";import{t as s}from"./icon.CGwYNEY7.js";import{n as c}from"./normalize-props.DU-ELhNM.js";var l=c(),u=`retry.ts`,d=`export async function retry<T>(run: () => Promise<T>, times = 3): Promise<T> {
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