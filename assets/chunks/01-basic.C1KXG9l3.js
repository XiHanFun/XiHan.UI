import{a,i,n,o,s,t}from"./code-view.9f-4v3L-.js";import{n as r}from"./normalize-props.D8XowaQV.js";var e=r(),c=`export function createTicker(intervalTime: number) {
  let handle = 0
  return {
    start(onTick: () => void) {
      handle = setInterval(onTick, intervalTime)
    },
    stop() {
      clearInterval(handle)
    },
  }
}`;function l(){return e.jsxs(s,{code:c,lang:`typescript`,fileName:`ticker.ts`,complete:!0,style:{inlineSize:`100%`},children:[e.jsxs(i,{children:[e.jsx(n,{}),e.jsx(a,{})]}),e.jsx(o,{children:e.jsx(t,{})})]})}export{l as default};