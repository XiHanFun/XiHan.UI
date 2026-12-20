import{a as e,l as t,r as n}from"./dist.BD2zpXpI.js";async function r(){let r=document.getElementById(`sound-designer`),i=n(),a={wave:`triangle`};for(let e of r.querySelectorAll(`xh-slider`)){let t=e.dataset.param,n=e.querySelector(`[data-value]`);a[t]=Number(e.getAttribute(`default-value`)),e.addEventListener(`value-change`,e=>{a[t]=e.detail.value[0],n.textContent=a[t],s()})}document.getElementById(`sound-designer-wave`).addEventListener(`value-change`,e=>{a.wave=e.detail.value,s()});let o=()=>Math.max(.01,a.decay/1e3);function s(){document.getElementById(`sound-designer-code`).textContent=`sound.play({
  layers: [
    {
      kind: 'oscillator',
      wave: '${a.wave}',
      frequency: glide(${a.from}, ${a.to}, ${o().toFixed(3)}),
      gain: strike(${a.peak}, ${(a.attack/1e3).toFixed(3)}, ${o().toFixed(3)}),
    },
  ],
  space: ${a.space},
})`}s(),document.getElementById(`sound-designer-play`).addEventListener(`click`,()=>i.play({layers:[{kind:`oscillator`,wave:a.wave,frequency:e(a.from,a.to,o()),gain:t(a.peak,a.attack/1e3,o())}],space:a.space}))}export{r as default};