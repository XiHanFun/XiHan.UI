// 浮层门禁共享：族发现、名单与皮肤排布核验。
// 供 check-overlay-strategy / check-overlay-size / check-overlay-positioned 三道门禁引用，
// 每道只取自己需要的那份名单，覆盖范围由各脚本显式挑选。
import { readdir, readFile } from 'node:fs/promises'
import { readConnectSource, readConnectSources } from './connect-getters.mjs'

export const HEADLESS = 'packages/engine/headless/src'
export const SKINS = 'packages/design/styles/css'

/**
 * 定位不吃引擎坐标的 positioner，连同理由。
 * 名单之外的 positioner 一律受坐标系门禁管辖——族成员从解剖里扫出来，手写清单会漏。
 * check-overlay-strategy 用全表；check-overlay-size 用 SIZE_NOT_ENGINE_POSITIONED 子集。
 */
export const NOT_ENGINE_POSITIONED = {
  'command': '面板偏上居中由皮肤的 inset + flex 排布，不问引擎要坐标',
  'dialog': '居中由皮肤的 inset + flex 排布，不问引擎要坐标',
  'drawer': '贴边由皮肤的 inset 排布，不问引擎要坐标',
  'floating-panel': '位置由用户拖出来、存在机器里，不问引擎要坐标',
  'image-viewer': '全屏居中由皮肤的 inset + flex 排布，不问引擎要坐标',
}

/**
 * check-overlay-size 跳过可用高度检查的「不吃引擎坐标」子集。
 * 与 NOT_ENGINE_POSITIONED 的差异：不含 floating-panel——它在 size 门禁里走 SIZE_EXEMPT，
 * 名单过期时（已接上可用高度）仍会被揪出来。
 */
export const SIZE_NOT_ENGINE_POSITIONED = new Set(['command', 'dialog', 'drawer', 'image-viewer'])

/**
 * 没有自己机器、跑别人机器的：坐标系与 size 开关都在被复用的那台机器上。
 * check-overlay-strategy 与 check-overlay-size 共用；check-overlay-positioned 只看 connect，不用。
 */
export const COMPOSED = {
  popconfirm: 'popover',
}

/**
 * 皮肤不给 positioner 定坐标系的：定位模式与坐标全部由连接层写进内联 style。
 *
 * 从前这里是一个只有名字的 Set——「皮肤不管定位」是一句自述，没人核得出真假，
 * 后来有人在那份皮肤里补一条 position: absolute 也不会有任何提示（内联赢，那条是死声明，
 * 却会让读代码的人以为坐标系是 absolute）。改成带理由的对象，并由门禁反过来核实：
 * 登记了就**不许**在 positioner 上声明 position。
 * 只有 check-overlay-strategy 用。
 */
export const NO_SKIN_RULE = {
  tour: '坐标与定位模式全由连接层写进内联 style，皮肤这一层只管层号、指针与居中步的铺满',
}

/**
 * 没有 positioner 部件、面板由皮肤 position: absolute 排布的浮层，连同理由。
 * 按解剖发现不到它们，三道门禁都用 verifySkinPositioned 逐项核实登记理由仍成立：
 * 解剖没有 positioner、connect 不碰定位引擎（SKIN_POSITIONED_NESTED 登记的部件除外）、
 * 皮肤 content 是 absolute 且层级走 --xh-layer-popover（直接引用或经公开槽、逻辑层私有槽兜底）。
 */
export const SKIN_POSITIONED = {
  'navigation-menu': '面板贴着自己那一项落在列表下方，由皮肤 position: absolute 排布，不需要 flip / shift',
}

/**
 * 皮肤排布的浮层里另由定位引擎落位的内嵌浮面，按组件、部件登记理由。
 * 它们装在面板里，坐标走面板的布局系（strategy absolute），随面板一起进退场、不排页面级层序，
 * 所以不归 fixed 坐标系那一套；面板本身仍由皮肤排布。verifySkinPositioned 逐 getter 核：
 * 接了定位引擎的 getter 必须是这里登记的部件，登记的部件也必须真接了
 */
export const SKIN_POSITIONED_NESTED = {
  'navigation-menu': {
    'branch-content': '侧向弹出的子级贴着开关落位、行尾空间不够时翻面，装在面板里随面板进退场',
  },
}

const ENGINE = /overlayPositioned|computePosition/
const GETTER = /\bget[A-Z][A-Za-z0-9]*Props\s*[:=]/

/** connect 里接了定位引擎的部件：逐份文件按 getter 切、不越过文件边界，getter 之外的导入与辅助不算 */
function partsUsingEngine(sources) {
  const out = []
  for (const source of sources) {
    for (const m of source.matchAll(new RegExp(GETTER.source, 'g'))) {
      const getter = m[0].replace(/\s*[:=]$/, '')
      const next = source.slice(m.index + getter.length).search(GETTER)
      const body = source.slice(m.index, next < 0 ? source.length : m.index + getter.length + next)
      const part = getter.replace(/^get/, '').replace(/Props$/, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
      if (ENGINE.test(body) && !out.includes(part))
        out.push(part)
    }
  }
  return out
}

export async function read(path) {
  try {
    return await readFile(path, 'utf8')
  }
  catch {
    return null
  }
}

/** 某组件的 connect 源码，按部件组拆出去的 `<名>.connect.<组>.ts` 一并拼进来；没有 connect 返回 null。 */
export async function readConnect(name) {
  return readConnectSource(name, HEADLESS).catch(() => null)
}

/** 某组件 connect 的各份源码（主文件在前），按 getter 切片时逐份切、不越过文件边界；没有 connect 返回 null。 */
export async function readConnectFiles(name) {
  const files = await readConnectSources(name, HEADLESS).catch(() => null)
  return files && files.map(({ source }) => source)
}

/** 组件皮肤连同它传递引入的 Family Recipe；门禁不能把家族声明误判成组件缺失。 */
export async function readSkinWithFamilies(name) {
  const skin = await read(`${SKINS}/${name}.css`)
  if (!skin)
    return skin
  const family = []
  for (const match of skin.matchAll(/@import\s+['"]\.\.\/family\/([\w-]+\.css)['"]/g))
    family.push(await read(`packages/design/styles/family/${match[1]}`) ?? '')
  return `${family.join('\n')}\n${skin}`
}

/** 取出 [data-scope='<名>'][data-part='content'] 那条规则的声明块。 */
export function contentRule(css, name) {
  const m = css.match(new RegExp(`\\[data-scope='${name}'\\]\\[data-part='content'\\]\\s*\\{([^}]*)\\}`))
  return m ? m[1] : null
}

/** 登记为皮肤排布的浮层，三处事实都对得上才算成立。 */
export async function verifySkinPositioned(name) {
  const anatomy = await read(`${HEADLESS}/${name}/${name}.anatomy.ts`)
  const connect = await readConnectFiles(name)
  const css = await read(`${SKINS}/${name}.css`)
  const errs = []
  if (anatomy == null)
    errs.push('找不到解剖')
  else if (anatomy.includes('\'positioner\''))
    errs.push('解剖里已有 positioner 部件，它会被当作引擎浮层发现，不该再留在 SKIN_POSITIONED')
  if (connect == null) {
    errs.push('找不到 connect')
  }
  else {
    const nested = SKIN_POSITIONED_NESTED[name] ?? {}
    const engineParts = partsUsingEngine(connect)
    for (const part of engineParts) {
      if (!Object.hasOwn(nested, part))
        errs.push(`connect 的 ${part} 已接定位引擎（overlayPositioned / computePosition），登记理由不再成立；是装在面板里的内嵌浮面就登进 SKIN_POSITIONED_NESTED`)
    }
    for (const part of Object.keys(nested)) {
      if (!engineParts.includes(part))
        errs.push(`SKIN_POSITIONED_NESTED 登记了 ${part}，但它的 getter 没接定位引擎，登记已过期`)
    }
  }
  if (css == null) {
    errs.push('找不到皮肤')
  }
  else {
    const rule = contentRule(css, name)
    const layer = new RegExp(`z-index:\\s*var\\((?:--xh-${name}-layer,\\s*var\\(--xh-_layer,\\s*var\\(--xh-layer-popover\\)\\)|--xh-${name}-layer,\\s*var\\(--xh-layer-popover\\)|--xh-layer-popover)\\)`)
    if (rule == null)
      errs.push('皮肤里找不到 content 规则')
    else if (!/position:\s*absolute/.test(rule))
      errs.push('皮肤的 content 不是 position: absolute')
    else if (!layer.test(rule))
      errs.push(`皮肤的 content 层级没走公开槽 → --xh-_layer → --xh-layer-popover 的层级链`)
  }
  return errs
}

/** 有 positioner 部件的组件即浮层族。 */
export async function discoverFamilies() {
  const dirs = await readdir(HEADLESS, { withFileTypes: true })
  const found = []
  for (const d of dirs) {
    if (!d.isDirectory())
      continue
    const anatomy = await read(`${HEADLESS}/${d.name}/${d.name}.anatomy.ts`)
    if (anatomy?.includes('\'positioner\''))
      found.push(d.name)
  }
  return found.sort()
}
