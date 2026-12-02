import{zk as e}from"./theme.0hwIxJg_.js";import{n as t}from"./normalize-props.B5IWdlAV.js";import{n,o as r,r as i,t as a}from"./diff-view.MOQPwmIh.js";var o=t(),s=e(`export function clamp(n: number, min: number) {
  return Math.max(n, min)
}`,`export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}`),c=[`sm`,`md`,`lg`];function l(){return(0,o.jsx)(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`12px`},children:c.map(e=>(0,o.jsxs)(i,{model:s,size:e,children:[(0,o.jsx)(n,{children:`src/clamp.ts · ${e}`}),(0,o.jsx)(r,{children:(0,o.jsx)(a,{})})]},e))})}export{l as default};