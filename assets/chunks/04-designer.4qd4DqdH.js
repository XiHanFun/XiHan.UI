import{a,l as t,r}from"./dist.DaINTY1Q.js";async function n(){let n=document.getElementById(`sound-designer`),i=r(),e={wave:`triangle`};for(let a of n.querySelectorAll(`xh-slider`)){let t=a.dataset.param,r=a.querySelector(`[data-value]`);e[t]=Number(a.getAttribute(`default-value`)),a.addEventListener(`value-change`,a=>{e[t]=a.detail.value[0],r.textContent=e[t],s()})}document.getElementById(`sound-designer-wave`).addEventListener(`value-change`,a=>{e.wave=a.detail.value,s()});let o=()=>Math.max(.01,e.decay/1e3);function s(){document.getElementById(`sound-designer-code`).textContent=`sound.play({
  layers: [
    {
      kind: 'oscillator',
      wave: '${e.wave}',
      frequency: glide(${e.from}, ${e.to}, ${o().toFixed(3)}),
      gain: strike(${e.peak}, ${(e.attack/1e3).toFixed(3)}, ${o().toFixed(3)}),
    },
  ],
  space: ${e.space},
})`}s(),document.getElementById(`sound-designer-play`).addEventListener(`click`,()=>i.play({layers:[{kind:`oscillator`,wave:e.wave,frequency:a(e.from,e.to,o()),gain:t(e.peak,e.attack/1e3,o())}],space:e.space}))}export{n as default};