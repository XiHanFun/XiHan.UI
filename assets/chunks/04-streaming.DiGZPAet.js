async function e(){let e=document.getElementById(`code-view-streaming`),t=0,n=()=>{e.isConnected&&(t=Math.min(t+2,101),e.setAttribute(`code`,`async function load(id: string) {
  const res = await fetch(\`/api/items/\${id}\`)
  return res.json()
}`.slice(0,t)),t>=101?e.setAttribute(`complete`,``):setTimeout(n,60))};n()}export{e as default};