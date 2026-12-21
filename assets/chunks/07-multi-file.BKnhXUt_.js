import{Hk as e,Vk as t}from"./theme.B-IC5ptO.js";import{a as n,i as r,n as i,o as a,r as o,t as s}from"./accordion.BYORp7fu.js";import{o as c,r as l,t as u}from"./diff-view.Y-daqRUd.js";import{n as d}from"./normalize-props.Dswn61hU.js";var f=d(),p=e(`diff --git a/src/client.ts b/src/client.ts
--- a/src/client.ts
+++ b/src/client.ts
@@ -1,3 +1,4 @@
 export function createClient(base: string) {
-  return fetchJson(base, { timeout: 5000 })
+  const headers = { accept: "application/json" }
+  return fetchJson(base, { timeout: 30000, headers })
 }
diff --git a/src/retry.ts b/src/retry.ts
--- a/src/retry.ts
+++ b/src/retry.ts
@@ -1,4 +1,4 @@
-export const MAX_RETRIES = 3
+export const MAX_RETRIES = 5
 export function shouldRetry(status: number) {
   return status >= 500
 }
`).map(e=>{let n=(e.newPath??e.oldPath??``).replace(/^[ab]\//,``);return{path:n,model:{...e,oldPath:n,newPath:n},stats:t(e)}}),m=p.reduce((e,t)=>e+t.stats.added,0),h=p.reduce((e,t)=>e+t.stats.removed,0);function g(){return f.jsxs(`div`,{style:{display:`grid`,gap:`8px`,inlineSize:`100%`},children:[f.jsx(`span`,{children:`${p.length} 个文件，+${m} −${h}`}),f.jsx(n,{multiple:!0,defaultValue:p.map(e=>e.path),children:p.map(e=>f.jsxs(r,{value:e.path,children:[f.jsx(i,{children:f.jsxs(a,{children:[f.jsx(`span`,{children:e.path}),f.jsxs(`span`,{style:{display:`flex`,alignItems:`center`,gap:`8px`},children:[f.jsx(`span`,{children:`+${e.stats.added} −${e.stats.removed}`}),f.jsx(o,{})]})]})}),f.jsx(s,{children:f.jsx(l,{model:e.model,children:f.jsx(c,{children:f.jsx(u,{})})})})]},e.path))})]})}export{g as default};