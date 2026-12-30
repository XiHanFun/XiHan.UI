import{Bk as e}from"./theme.B7hd0UZg.js";import{n,o,r,t}from"./diff-view.DgZEuH6e.js";import{n as a}from"./normalize-props.BtPvaDhE.js";var i=a(),s=e(`export function clamp(n: number, min: number) {
  return Math.max(n, min)
}`,`export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}`),c=[`sm`,`md`,`lg`];function l(){return i.jsx(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`12px`},children:c.map(e=>i.jsxs(r,{model:s,size:e,children:[i.jsx(n,{children:`src/clamp.ts · ${e}`}),i.jsx(o,{children:i.jsx(t,{})})]},e))})}export{l as default};