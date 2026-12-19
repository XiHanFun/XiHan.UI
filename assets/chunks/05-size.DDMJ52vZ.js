import{Bk as e}from"./theme.DQ-FYeFQ.js";import{n as t,o as n,r,t as i}from"./diff-view.CGlWkHzM.js";import{n as a}from"./normalize-props.Bqjcu0Of.js";var o=a(),s=e(`export function clamp(n: number, min: number) {
  return Math.max(n, min)
}`,`export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}`),c=[`sm`,`md`,`lg`];function l(){return o.jsx(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`12px`},children:c.map(e=>o.jsxs(r,{model:s,size:e,children:[o.jsx(t,{children:`src/clamp.ts · ${e}`}),o.jsx(n,{children:o.jsx(i,{})})]},e))})}export{l as default};