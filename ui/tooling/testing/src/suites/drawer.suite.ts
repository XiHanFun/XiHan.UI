import type { ConformanceSuite, FixtureNode } from '../conformance/types'
import { drawerAnatomy, drawerKeyboard } from '@xihan-ui/headless'
import { nativeActivation } from './shared/native-activation'
import { expectFocusSkips, expectInlineSlot } from './shared/panel-gesture'
import { heldPress } from './shared/press-channel'

const APG = 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/'

/** 面板里放一个改尺把手。 */
function withResizeTrigger(base: FixtureNode): FixtureNode {
  return {
    ...base,
    children: base.children?.map(child => child.part === 'content'
      ? { ...child, children: [...(child.children ?? []), { part: 'resize-trigger' }] }
      : child),
  }
}

/** 关闭钮写在标题旁：文档序上它排在第一个真正的控件之前。 */
function withLeadingClose(base: FixtureNode): FixtureNode {
  return {
    ...base,
    children: base.children?.map(child => child.part !== 'content'
      ? child
      : {
          ...child,
          children: [
            ...(child.children ?? []).filter(node => node.part === 'title'),
            ...(child.children ?? []).filter(node => node.part === 'close-trigger'),
            ...(child.children ?? []).filter(node => node.part !== 'title' && node.part !== 'close-trigger'),
          ],
        }),
  }
}

/** 面板里除了关闭钮没有别的可聚焦节点。 */
function withOnlyClose(base: FixtureNode): FixtureNode {
  return {
    ...base,
    children: base.children?.map(child => child.part !== 'content'
      ? child
      : { ...child, children: (child.children ?? []).filter(node => node.part !== undefined) }),
  }
}

/** 面板分成头、正文、尾三段，正文段包在作者自己的表单里；不放关闭钮。 */
function withSections(base: FixtureNode): FixtureNode {
  return {
    ...base,
    children: base.children?.map(child => child.part !== 'content'
      ? child
      : {
          ...child,
          children: [
            { part: 'header', children: [{ part: 'title', text: '标题' }] },
            { tag: 'form', children: [{ part: 'body', children: [{ tag: 'button', text: '确认', attrs: { type: 'button' } }] }] },
            { part: 'footer' },
          ],
        }),
  }
}

// 抽屉 = 贴边渲染的对话框：ARIA 与键盘契约逐条相同，多出来的是 placement 与改尺。
// backdrop / positioner 由 content 组件内部装配，不作为独立 fixture 节点；
// 采集器仍会从 document 抓到它们。
export const drawerSuite: ConformanceSuite = {
  component: 'drawer',
  anatomy: drawerAnatomy,
  keyboard: drawerKeyboard,
  fixture: {
    part: 'root',
    children: [
      { part: 'trigger', text: '打开' },
      {
        part: 'content',
        children: [
          { part: 'title', text: '标题' },
          { part: 'description', text: '描述' },
          { tag: 'button', text: '确认', attrs: { 'data-testid': 'confirm' } },
          // 单图标钮照文档留空：字形由皮肤画，名字由 translations 给；塞进与缺省英文名字对不上的字就是 2.5.3 违规
          { part: 'close-trigger', tag: 'button' },
        ],
      },
    ],
  },
  cases: [
    {
      name: '关闭钮写在标题旁：初始焦点越过它，落到第一个真正的控件上',
      spec: { apg: `${APG}#keyboardinteraction` },
      props: { defaultOpen: true },
      fixture: withLeadingClose,
      steps: [
        { kind: 'settle', until: { activeElement: 'content' } },
        expectFocusSkips('drawer', 'close-trigger', 'confirm'),
      ],
    },
    {
      name: '除了关闭钮没有别的控件：初始焦点仍落在关闭钮上',
      spec: { apg: `${APG}#keyboardinteraction` },
      props: { defaultOpen: true },
      fixture: withOnlyClose,
      steps: [
        {
          kind: 'settle',
          until: { activeElement: 'close-trigger' },
          expect: { activeElement: 'close-trigger' },
        },
      ],
    },
    {
      name: 'contained：遮罩与定位层改按容器画，三处角色节点一起报 data-contained',
      spec: { apg: APG },
      props: { contained: true, defaultOpen: true },
      initial: {
        parts: {
          backdrop: { 'data-contained': '' },
          positioner: { 'data-contained': '' },
          content: { 'data-contained': '' },
        },
      },
    },
    {
      name: '不给 contained 时一个属性都不写出来，浮层照旧铺满视口',
      spec: { apg: APG },
      props: { defaultOpen: true },
      initial: {
        parts: {
          backdrop: { 'data-contained': null },
          positioner: { 'data-contained': null },
          content: { 'data-contained': null },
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
      // Enter / Space 由平台的按钮激活行为翻成 click，我们不自己接这两个键；
      // "click 后打开并把焦点移入 content"由本套件其它用例验
      name: 'Enter / Space 打开：trigger 是原生 <button type="button">，激活交给平台',
      spec: { apg: APG },
      covers: ['drawer.kbd.open-on-trigger'],
      steps: [nativeActivation('drawer', 'trigger')],
    },
    {
      name: '初始关闭：root 留在原地并已标出滑出边，content 不渲染',
      spec: { apg: APG, zag: 'drawer.machine#initialState' },
      initial: {
        order: ['root', 'trigger'],
        counts: { content: 0, backdrop: 0 },
        parts: {
          // placement 缺省即 right；收起态也要说得出方向
          root: { 'data-placement': 'right', 'data-state': 'closed' },
          trigger: {
            'type': 'button',
            'aria-haspopup': 'dialog',
            'aria-expanded': 'false',
            'data-state': 'closed',
            // 页面上的独立文字按钮：Action Control text 档 md，缺省中性描边
            'data-xh-action-control': '',
            'data-xh-action-profile': 'text',
            'data-xh-action-display': 'always',
            'data-xh-action-size': 'md',
            'data-xh-action-variant': 'outline',
            'data-pressed': null,
          },
        },
      },
    },
    {
      name: '点击 trigger 打开：content 挂载，ARIA 接线完整，root 与 content 同步转 open',
      spec: { apg: `${APG}#roles_states_properties` },
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'settle',
          until: { present: 'content' },
          expect: {
            counts: { content: 1, backdrop: 1, positioner: 1 },
            parts: {
              'root': { 'data-state': 'open' },
              'trigger': { 'aria-expanded': 'true', 'data-state': 'open' },
              'content': {
                'role': 'dialog',
                'aria-modal': 'true',
                'tabindex': '-1',
                'data-state': 'open',
                'data-placement': 'right',
                'aria-labelledby': '@part(title)',
                'aria-describedby': '@part(description)',
              },
              // 面板角落的叉：Action Control icon 档 sm、ghost 面
              'close-trigger': {
                'type': 'button',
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
      ],
    },
    {
      name: 'placement 决定滑出边：root 与 content 始终报同一条边，改 placement 两边一起走',
      spec: { apg: APG },
      props: { placement: 'left' },
      steps: [
        {
          kind: 'click',
          part: 'trigger',
          expect: { parts: { root: { 'data-placement': 'left' } } },
        },
        {
          kind: 'settle',
          until: { present: 'content' },
          expect: {
            parts: {
              root: { 'data-placement': 'left' },
              // content 被 portal 出去了，写在 root 上的选择器够不着它，它必须自带这条边
              content: { 'data-placement': 'left' },
            },
          },
        },
        {
          kind: 'setProps',
          props: { placement: 'bottom' },
          expect: {
            parts: {
              root: { 'data-placement': 'bottom' },
              content: { 'data-placement': 'bottom' },
            },
          },
        },
      ],
    },
    {
      name: '点击 close-trigger 关闭：content 卸载，trigger 归位',
      spec: { apg: `${APG}#keyboardinteraction` },
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { present: 'content' } },
        { kind: 'click', part: 'close-trigger' },
        {
          kind: 'settle',
          until: { absent: 'content' },
          expect: {
            order: ['root', 'trigger'],
            counts: { content: 0 },
            parts: {
              root: { 'data-state': 'closed' },
              trigger: { 'aria-expanded': 'false', 'data-state': 'closed' },
            },
          },
        },
      ],
    },
    {
      name: '打开：焦点落在 content 内首个可聚焦元素（非 content 容器本身）',
      spec: { apg: `${APG}#keyboardinteraction` },
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'settle',
          until: { activeElement: 'content' },
          expect: { activeElement: { part: 'content', exact: false } },
        },
      ],
    },
    {
      name: '非模态抽屉：aria-modal 显式为 false，但焦点照样进 content',
      spec: { apg: `${APG}#roles_states_properties` },
      // 焦点域无条件建，只有陷不陷焦点看 modal
      props: { modal: false },
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'settle',
          until: { activeElement: 'content' },
          expect: {
            activeElement: { part: 'content', exact: false },
            // 省略与显式 false 在读屏那里不是一回事
            parts: { content: { 'aria-modal': 'false' } },
          },
        },
      ],
    },
    {
      name: 'alertdialog 抽屉：焦点落在 content 容器本身（不预选按钮）',
      spec: { apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/' },
      props: { role: 'alertdialog' },
      steps: [
        { kind: 'click', part: 'trigger' },
        {
          kind: 'settle',
          until: { activeElement: 'content' },
          expect: {
            activeElement: { part: 'content', exact: true },
            parts: { content: { role: 'alertdialog' } },
          },
        },
      ],
    },
    {
      name: 'Escape 关闭：content 卸载且焦点归还 trigger',
      spec: { apg: `${APG}#keyboardinteraction` },
      covers: ['drawer.kbd.escape'],
      steps: [
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { activeElement: 'content' } },
        { kind: 'key', key: 'Escape' },
        {
          kind: 'settle',
          until: { absent: 'content' },
          expect: {
            counts: { content: 0 },
            parts: { root: { 'data-state': 'closed' }, trigger: { 'data-state': 'closed' } },
          },
        },
        {
          kind: 'settle',
          until: { activeElement: 'trigger' },
          expect: { activeElement: 'trigger' },
        },
      ],
    },
    {
      name: '受控 open：点击只发 open-change 不自改 DOM，父写回 open 后才打开',
      spec: { adr: 'controlled-uncontrolled' },
      props: { open: false },
      steps: [
        {
          kind: 'click',
          part: 'trigger',
          expect: {
            counts: { content: 0 },
            parts: { root: { 'data-state': 'closed' } },
            events: [{ type: 'open-change', detail: { open: true } }],
          },
        },
        { kind: 'setProps', props: { open: true } },
        {
          kind: 'settle',
          until: { present: 'content' },
          expect: {
            counts: { content: 1 },
            parts: { root: { 'data-state': 'open' }, content: { 'data-state': 'open' } },
          },
        },
      ],
    },
    {
      name: 'Space / Enter 按住与触屏按下：触发器与关闭钮各自投影 data-pressed，抬起、失焦或指针取消撤下',
      spec: { adr: 'press-channel' },
      covers: ['drawer.kbd.press'],
      steps: [
        heldPress('drawer', 'trigger'),
        { kind: 'click', part: 'trigger' },
        { kind: 'settle', until: { present: 'content' } },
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
    {
      name: '作者不写结构：三端都照 drawerStructure 铺出页头、页脚的取消与确定和关闭钮；标题与说明接上 content 的名字与描述',
      spec: { apg: `${APG}#roles_states_properties` },
      fixture: (): FixtureNode => ({ part: 'root', defaultStructure: true }),
      props: { defaultOpen: true, title: '删除文件？', description: '删除后无法恢复。' },
      initial: {
        order: ['root', 'backdrop', 'positioner', 'content', 'header', 'title', 'description', 'footer', 'cancel-trigger', 'confirm-trigger', 'close-trigger'],
        parts: {
          'content': { 'aria-labelledby': '@part(title)', 'aria-describedby': '@part(description)' },
          // 页脚两颗动作钮与命令式服务同一档：text 档 md，确定 solid、取消 outline
          'confirm-trigger': {
            'type': 'button',
            'data-xh-action-control': '',
            'data-xh-action-profile': 'text',
            'data-xh-action-size': 'md',
            'data-xh-action-variant': 'solid',
            'aria-busy': null,
            'data-loading': null,
          },
          'cancel-trigger': {
            'type': 'button',
            'data-xh-action-control': '',
            'data-xh-action-profile': 'text',
            'data-xh-action-size': 'md',
            'data-xh-action-variant': 'outline',
          },
        },
      },
    },
    {
      name: '作者不写结构：点取消发 cancel-press 并收起',
      spec: { apg: `${APG}#keyboardinteraction` },
      fixture: (): FixtureNode => ({ part: 'root', defaultStructure: true }),
      props: { defaultOpen: true, title: '删除文件？' },
      steps: [
        { kind: 'click', part: 'cancel-trigger', expect: { events: [{ type: 'cancel-press' }, { type: 'open-change', detail: { open: false, reason: 'close-trigger' } }, { type: 'exit-complete', detail: null }] } },
        { kind: 'settle', until: { absent: 'content' }, expect: { counts: { content: 0 } } },
      ],
    },
    {
      name: '作者不写结构：点确定收起（确认回调同步返回）',
      spec: { apg: `${APG}#keyboardinteraction` },
      fixture: (): FixtureNode => ({ part: 'root', defaultStructure: true }),
      props: { defaultOpen: true, title: '删除文件？' },
      steps: [
        { kind: 'click', part: 'confirm-trigger', expect: { events: [{ type: 'open-change', detail: { open: false, reason: 'close-trigger' } }, { type: 'exit-complete', detail: null }] } },
        { kind: 'settle', until: { absent: 'content' }, expect: { counts: { content: 0 } } },
      ],
    },
  ],
}
