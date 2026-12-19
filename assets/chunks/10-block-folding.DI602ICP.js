import{o as e,s as t,t as n}from"./code-view.CCjuR1cy.js";import{t as r}from"./react.CoA_Z5ci.js";import{n as i}from"./normalize-props.Bqjcu0Of.js";var a=r(),o=i(),s=`export function createQueue<T>(limit: number) {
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
}`;function c(){let[r,i]=a.useState([11]);return o.jsxs(o.Fragment,{children:[o.jsx(t,{code:s,lang:`typescript`,complete:!0,lineNumbers:!0,blockFolding:!0,folded:r,onFoldedChange:e=>i(e.folded),style:{inlineSize:`100%`},children:o.jsx(e,{children:o.jsx(n,{})})}),o.jsx(`span`,{"data-demo-output":!0,children:`折叠着的块头：${r.length>0?r.join(`、`):`无`}`})]})}export{c as default};