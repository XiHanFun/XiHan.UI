import type { ConformanceSuite, FixtureNode } from '@xihan-ui/testing'
import { drawerAnatomy, drawerKeyboard } from '@xihan-ui/headless'
import { expectInlineSlot, heldPress, nativeActivation } from '@xihan-ui/testing'

/** 面板里放一个改尺把手。 */
function withResizeTrigger(base: FixtureNode): FixtureNode {
  const wrap = (node: FixtureNode): FixtureNode => node.part === 'content'
    ? { ...node, children: [...(node.children ?? []), { part: 'resize-trigger', tag: 'div' }] }
    : node.children ? { ...node, children: node.children.map(wrap) } : node
  return wrap(base)
}

/** 面板分成头、正文、尾三段，正文段包在作者自己的表单里；不放关闭钮。 */
function withSections(base: FixtureNode): FixtureNode {
  const wrap = (node: FixtureNode): FixtureNode => node.part === 'content'
    ? {
        ...node,
        children: [
          { part: 'header', tag: 'header', children: [{ part: 'title', tag: 'h2', text: '标题' }] },
          { tag: 'form', children: [{ part: 'body', tag: 'div', children: [{ tag: 'button', text: '确认', attrs: { type: 'button' } }] }] },
          { part: 'footer', tag: 'footer' },
        ],
      }
    : node.children ? { ...node, children: node.children.map(wrap) } : node
  return wrap(base)
}

const APG = 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/'

/**
 * WC 专属 drawer 规格。
 *
 * 与 dialog 同因单开一份：Light DOM 下 content 由作者写、常驻在那儿，关闭态靠
 * data-state=closed 与 positioner 的 hidden 收起；Vue 版则走退场租约，播完动画整棵卸载。
 * 共享套件按"卸载"写断言，在这边一条都对不上。
 *
 * 抽屉相对 dialog 只多一个 placement，因此这里重点验它：root 与 content 都要标出滑出边，
 * 其余（ARIA 接线、焦点进出、受控、Escape）与 dialog 同构，各留一条守住不回归。
 */
export const wcDrawerSuite: ConformanceSuite = {
  component: 'drawer',
  anatomy: drawerAnatomy,
  keyboard: drawerKeyboard,
  fixture: {
    // 显式写出 root：data-placement 与 data-state 都落在它身上，样式靠这两个决定
    // 抽屉从哪条边滑进来。dialog 的 WC fixture 没有这一层，因为它没有 placement
    part: 'root',
    tag: 'div',
    children: [
      { part: 'trigger', tag: 'button', text: '打开' },
      { part: 'backdrop', tag: 'div' },
      {
        part: 'positioner',
        tag: 'div',
        children: [
          {
            part: 'content',
            tag: 'div',
            children: [
              { part: 'title', tag: 'h2', text: '标题' },
              { part: 'description', tag: 'p', text: '描述' },
              { tag: 'button', text: '确认', attrs: { 'data-testid': 'confirm' } },
              // 单图标钮照文档留空：字形由皮肤画，名字由 translations 给；塞进与缺省英文名字对不上的字就是 2.5.3 违规
              { part: 'close-trigger', tag: 'button' },
            ],
          },
        ],
      },
    ],
  },
  cases: [
    {
      // Enter / Space 由平台的按钮激活行为翻成 click，我们不自己接这两个键
      name: 'Enter / Space 打开：trigger 是原生 <button type="button">，激活交给平台',
      spec: { apg: APG },
      covers: ['drawer.kbd.open-on-trigger'],
      steps: [nativeActivation('drawer', 'trigger')],
    },
    {
      name: '初始关闭：content 常驻、data-state=closed，滑出边默认 right',
      spec: { apg: APG },
      initial: {
        counts: { content: 1, trigger: 1 },
        parts: {
          'trigger': {
            'aria-haspopup': 'dialog',
            'aria-expanded': 'false',
            'data-state': 'closed',
            'aria-controls': '@part(content)',
            // 页面上的独立文字按钮：Action Control text 档 md，缺省中性描边
            'data-xh-action-control': '',
            'data-xh-action-profile': 'text',
            'data-xh-action-display': 'always',
            'data-xh-action-size': 'md',
            'data-xh-action-variant': 'outline',
            'data-pressed': null,
          },
          'content': { 'data-state': 'closed', 'role': 'dialog', 'data-placement': 'right' },
          'positioner': { 'data-state': 'closed' },
          // 面板角落的叉：Action Control icon 档 sm、ghost 面
          'close-trigger': {
            'data-xh-action-control': '',
            'data-xh-action-profile': 'icon',
            'data-xh-action-display': 'always',
            'data-xh-action-size': 'sm',
            'data-xh-action-variant': 'ghost',
            'data-pressed': null,
          },
        },
      },
    },
    {
      name: '放了正文段（隔着作者的表单也算）：面板带 data-sectioned；没放关闭钮：不带 data-closable',
      spec: { apg: APG },
      props: { defaultOpen: true },
      fixture: withSections,
      initial: { parts: { content: { 'data-sectioned': '', 'data-closable': null } } },
    },
    {
      name: '没放正文段：面板不带 data-sectioned；放了关闭钮：带 data-closable',
      spec: { apg: APG },
      props: { defaultOpen: true },
      initial: { parts: { content: { 'data-sectioned': null, 'data-closable': '' } } },
    },
    {
      // placement 是抽屉相对 dialog 唯一的新语义：样式靠它决定从哪一边滑进来，
      // 落不到 DOM 上的话四个方向长得一模一样
      name: 'placement=left：root 与 content 同步标出滑出边',
      spec: { apg: APG },
      props: { placement: 'left' },
      initial: {
        parts: {
          root: { 'data-placement': 'left' },
          content: { 'data-placement': 'left' },
        },
      },
    },
    {
      name: '点击 trigger 打开：ARIA 接线完整，root 与 content 同步转 open',
      spec: { apg: `${APG}#roles_states_properties` },
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'settle',
          until: { attr: { part: 'content', name: 'data-state', value: 'open' } },
          expect: {
            parts: {
              trigger: { 'aria-expanded': 'true', 'data-state': 'open' },
              content: {
                'role': 'dialog',
                'aria-modal': 'true',
                'tabindex': '-1',
                'data-state': 'open',
                'aria-labelledby': '@part(title)',
                'aria-describedby': '@part(description)',
              },
              positioner: { 'data-state': 'open' },
            },
          },
        },
      ],
    },
    {
      name: '打开后焦点移入 content 内首个可聚焦元素',
      spec: { apg: `${APG}#keyboardinteraction` },
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { activeElement: 'content' }, expect: { activeElement: { part: 'content', exact: false } } },
      ],
    },
    {
      name: 'Escape 关闭：data-state 回 closed 且焦点归还 trigger',
      spec: { apg: `${APG}#keyboardinteraction` },
      covers: ['drawer.kbd.escape'],
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { activeElement: 'content' } },
        { kind: 'key', key: 'Escape' },
        {
          kind: 'settle',
          until: { attr: { part: 'content', name: 'data-state', value: 'closed' } },
          expect: { parts: { trigger: { 'data-state': 'closed' }, positioner: { 'data-state': 'closed' } } },
        },
        { kind: 'settle', until: { activeElement: 'trigger' }, expect: { activeElement: 'trigger' } },
      ],
    },
    {
      name: '点击 close-trigger 关闭：data-state 回 closed，trigger 归位',
      spec: { apg: APG },
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { activeElement: 'content' } },
        { kind: 'click', part: 'close-trigger' },
        {
          kind: 'settle',
          until: { attr: { part: 'content', name: 'data-state', value: 'closed' } },
          expect: { parts: { trigger: { 'aria-expanded': 'false', 'data-state': 'closed' } } },
        },
      ],
    },
    {
      // 非模态时 aria-modal 要显式说 false，而不是省略：省略是"没说"，
      // 读屏对"没说"和"明确说了不是"处理不同
      name: '非模态抽屉：aria-modal 显式为 false，焦点照样进 content',
      spec: { apg: `${APG}#roles_states_properties` },
      props: { modal: false },
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'settle',
          until: { activeElement: 'content' },
          expect: {
            parts: {
              backdrop: { hidden: '' },
              content: { 'aria-modal': 'false' },
            },
          },
        },
      ],
    },
    {
      name: 'Space / Enter 按住与触屏按下：触发器与关闭钮各自投影 data-pressed，抬起、失焦或指针取消撤下',
      spec: { adr: 'press-channel' },
      covers: ['drawer.kbd.press'],
      // 模态打开期间触发器在 inert 的背景里（浏览器不让它接住焦点，jsdom 不实现 inert）：
      // 先在收起态按触发器，再点开按关闭钮
      steps: [
        heldPress('drawer', 'trigger'),
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { attr: { part: 'content', name: 'data-state', value: 'open' } } },
        heldPress('drawer', 'close-trigger'),
      ],
    },
    {
      name: '可调厚度：把手是 role=separator，推向页面那一侧变厚；Shift 大步，Home / End 推到上下限，推一步发一次意图',
      spec: { apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/' },
      covers: ['drawer.kbd.resize-step', 'drawer.kbd.resize-large', 'drawer.kbd.resize-bound'],
      // 上限取得比任何测试视口都窄：面板上限还受视口（或所在容器）夹取，窄视口里推不到更大的数
      props: { defaultOpen: true, resizable: true, minPanelSize: 200, maxPanelSize: 360 },
      fixture: withResizeTrigger,
      initial: {
        parts: {
          'resize-trigger': {
            'role': 'separator',
            'aria-orientation': 'vertical',
            'aria-label': 'Resize drawer',
            'aria-valuemin': '200',
            'aria-valuemax': '360',
            'tabindex': '0',
            'data-placement': 'right',
            'hidden': null,
          },
        },
      },
      steps: [
        { kind: 'focus', part: 'resize-trigger' },
        { kind: 'key', key: 'End', expect: { events: [{ type: 'panel-size-change', detail: { panelSize: 360 } }] } },
        expectInlineSlot('drawer', 'content', '--xh-_drawer-panel-size', '360px', '厚度写在内联样式的私有槽里，三端的 style 序列化各不相同'),
        { kind: 'key', key: 'ArrowRight', modifiers: ['Shift'], expect: { events: [{ type: 'panel-size-change', detail: { panelSize: 320 } }] } },
        { kind: 'key', key: 'ArrowRight', expect: { events: [{ type: 'panel-size-change', detail: { panelSize: 312 } }] } },
        { kind: 'key', key: 'Home', expect: { events: [{ type: 'panel-size-change', detail: { panelSize: 200 } }] } },
        expectInlineSlot('drawer', 'content', '--xh-_drawer-panel-size', '200px', '推到下限'),
      ],
    },
  ],
}
