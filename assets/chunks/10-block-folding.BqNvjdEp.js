import{o,s,t}from"./code-view.D9dcCR38.js";import{t as r}from"./react.BtYpAJzN.js";import{n}from"./normalize-props.cKvXbzEd.js";var a=r(),e=n(),i=`export function createQueue<T>(limit: number) {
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
}`;function c(){let[r,n]=a.useState([11]);return e.jsxs(e.Fragment,{children:[e.jsx(s,{code:i,lang:`typescript`,complete:!0,lineNumbers:!0,blockFolding:!0,folded:r,onFoldedChange:o=>n(o.folded),style:{inlineSize:`100%`},children:e.jsx(o,{children:e.jsx(t,{})})}),e.jsx(`span`,{"data-demo-output":!0,children:`折叠着的块头：${r.length>0?r.join(`、`):`无`}`})]})}export{c as default};