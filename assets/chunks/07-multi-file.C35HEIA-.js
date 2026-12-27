import{Hk as e,Vk as s}from"./theme.DKdrP0Xi.js";import{a,i,n,o,r,t}from"./accordion.B565zGyC.js";import{o as c,r as l,t as u}from"./diff-view.zU2xtBut.js";import{n as d}from"./normalize-props.tQ8GPQK6.js";var f=d(),p=e(`diff --git a/src/client.ts b/src/client.ts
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
`).map(e=>{let a=(e.newPath??e.oldPath??``).replace(/^[ab]\//,``);return{path:a,model:{...e,oldPath:a,newPath:a},stats:s(e)}}),m=p.reduce((e,s)=>e+s.stats.added,0),h=p.reduce((e,s)=>e+s.stats.removed,0);function g(){return f.jsxs(`div`,{style:{display:`grid`,gap:`8px`,inlineSize:`100%`},children:[f.jsx(`span`,{children:`${p.length} 个文件，+${m} −${h}`}),f.jsx(a,{multiple:!0,defaultValue:p.map(e=>e.path),children:p.map(e=>f.jsxs(i,{value:e.path,children:[f.jsx(n,{children:f.jsxs(o,{children:[f.jsx(`span`,{children:e.path}),f.jsxs(`span`,{style:{display:`flex`,alignItems:`center`,gap:`8px`},children:[f.jsx(`span`,{children:`+${e.stats.added} −${e.stats.removed}`}),f.jsx(r,{})]})]})}),f.jsx(t,{children:f.jsx(l,{model:e.model,children:f.jsx(c,{children:f.jsx(u,{})})})})]},e.path))})]})}export{g as default};