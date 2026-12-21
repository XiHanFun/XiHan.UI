import{a as e,i as t,n,o as r,s as i,t as a}from"./code-view.BXx8s15A.js";import{n as o}from"./normalize-props.Dswn61hU.js";var s=o(),c=`export function createTicker(intervalTime: number) {
  let handle = 0
  return {
    start(onTick: () => void) {
      handle = setInterval(onTick, intervalTime)
    },
    stop() {
      clearInterval(handle)
    },
  }
}`;function l(){return s.jsxs(i,{code:c,lang:`typescript`,fileName:`ticker.ts`,complete:!0,style:{inlineSize:`100%`},children:[s.jsxs(t,{children:[s.jsx(n,{}),s.jsx(e,{})]}),s.jsx(r,{children:s.jsx(a,{})})]})}export{l as default};