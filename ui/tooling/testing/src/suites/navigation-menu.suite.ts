import type { ConformanceSuite, FixtureNode, StepWithExpect } from '../conformance/types'
import { navigationMenuAnatomy, navigationMenuKeyboard } from '@xihan-ui/headless'
import { HOLD_DELAY } from '../conformance/frame'
import { heldPress, heldPressIgnored } from './shared/press-channel'

const APG = 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/'

const TRIGGER = '[data-scope="navigation-menu"][data-part="trigger"]'

const VALUES = ['products', 'docs', 'company'] as const

/** 不写结构时按数据铺：一个直达链接（当前页），一个带面板的入口，面板里一条链接与一枝子级。 */
const STRUCTURE_COLLECTION = [
  { value: 'home', label: '首页', href: '#home', current: true },
  {
    value: 'products',
    label: '产品',
    children: [
      { value: 'flow', label: '流程设计器', href: '#flow' },
      { value: 'more', label: '更多', children: [{ value: 'print', label: '打印设计器', href: '#print' }] },
    ],
  },
]

/**
 * 三项导航，每项一个 trigger + 一个面板，面板里各一条链接；末尾一根指示条与一个共享外壳。
 *
 * 面板刻意写在同一个 item 里、紧跟 trigger 之后：「Tab 从 trigger 走进展开的面板」
 * 靠的正是这个位置关系。指示条是 li——它得住在 list（ul）里才能以 list 为定位参照系。
 *
 * 禁用用 `disabled` 属性声明（Vue 侧它是组件 prop、不落 DOM）；
 * WC 侧接线时须经 authorDisabled 改写成 aria-disabled——集合条目绝不输出原生 disabled，
 * 原生禁用的按钮不可聚焦，"禁用项仍是方向键起点"这条规格在 WC 上会直接不成立。
 */
function menuTree(disabled?: string): FixtureNode {
  return {
    part: 'root',
    tag: 'nav',
    children: [
      {
        part: 'list',
        tag: 'ul',
        children: [
          ...VALUES.map((v): FixtureNode => {
            const attrs: Record<string, string> = { value: v }
            if (v === disabled)
              attrs.disabled = ''
            return {
              part: 'item',
              tag: 'li',
              children: [
                { part: 'trigger', tag: 'button', text: v, attrs },
                {
                  part: 'content',
                  attrs: { value: v },
                  children: [{ part: 'link', tag: 'a', text: `${v} 首页`, attrs: { href: `/${v}` } }],
                },
              ],
            }
          }),
          { part: 'indicator', tag: 'li' },
        ],
      },
      { part: 'viewport' },
    ],
  }
}

/**
 * 面板里带子级的导航：产品面板里一条直达链接、两枝子级（开关 + 方向标记，子级容器紧跟开关之后），
 * 文档面板里一条链接。文档序：link[0] 概览、link[1] Vue、link[2] React、link[3] CLI、link[4] 指南。
 *
 * current 指向当前页那条链接的 href；disabledBranch 给那一枝的开关写 disabled（Vue / React 侧是 prop，
 * WC 侧经 authorDisabled 改写成 aria-disabled）。
 */
function branchTree(options: { current?: string, disabledBranch?: string } = {}): FixtureNode {
  const link = (href: string, text: string): FixtureNode => ({
    part: 'link',
    tag: 'a',
    text,
    attrs: href === options.current ? { href, current: '' } : { href },
  })
  const branch = (value: string, text: string, links: FixtureNode[]): FixtureNode[] => [
    {
      part: 'branch-trigger',
      tag: 'button',
      attrs: value === options.disabledBranch ? { value, disabled: '' } : { value },
      children: [
        { tag: 'span', text },
        { part: 'branch-indicator', tag: 'span', attrs: { value } },
      ],
    },
    { part: 'branch-content', attrs: { value }, children: links },
  ]
  return {
    part: 'root',
    tag: 'nav',
    children: [{
      part: 'list',
      tag: 'ul',
      children: [
        {
          part: 'item',
          tag: 'li',
          children: [
            { part: 'trigger', tag: 'button', text: 'products', attrs: { value: 'products' } },
            {
              part: 'content',
              attrs: { value: 'products' },
              children: [
                link('/products', '概览'),
                ...branch('frameworks', '框架', [link('/vue', 'Vue'), link('/react', 'React')]),
                ...branch('tools', '工具', [link('/cli', 'CLI')]),
              ],
            },
          ],
        },
        {
          part: 'item',
          tag: 'li',
          children: [
            { part: 'trigger', tag: 'button', text: 'docs', attrs: { value: 'docs' } },
            { part: 'content', attrs: { value: 'docs' }, children: [link('/docs', '指南')] },
          ],
        },
      ],
    }],
  }
}

/**
 * 多级子级：产品面板里一条直达链接，框架里还有一枝生态、生态里再有一枝插件，另有一枝工具。
 * 文档序：branch-trigger / branch-content [0] 框架、[1] 生态、[2] 插件、[3] 工具；
 * link[0] 概览、link[1] Vue、link[2] Router、link[3] I18n、link[4] CLI。
 */
function deepBranchTree(options: { current?: string } = {}): FixtureNode {
  const link = (href: string, text: string): FixtureNode => ({
    part: 'link',
    tag: 'a',
    text,
    attrs: href === options.current ? { href, current: '' } : { href },
  })
  const branch = (value: string, text: string, children: FixtureNode[]): FixtureNode[] => [
    {
      part: 'branch-trigger',
      tag: 'button',
      attrs: { value },
      children: [
        { tag: 'span', text },
        { part: 'branch-indicator', tag: 'span', attrs: { value } },
      ],
    },
    { part: 'branch-content', attrs: { value }, children },
  ]
  return {
    part: 'root',
    tag: 'nav',
    children: [{
      part: 'list',
      tag: 'ul',
      children: [{
        part: 'item',
        tag: 'li',
        children: [
          { part: 'trigger', tag: 'button', text: 'products', attrs: { value: 'products' } },
          {
            part: 'content',
            attrs: { value: 'products' },
            children: [
              link('/products', '概览'),
              ...branch('frameworks', '框架', [
                link('/vue', 'Vue'),
                ...branch('ecosystem', '生态', [link('/router', 'Router'), ...branch('plugins', '插件', [link('/i18n', 'I18n')])]),
              ]),
              ...branch('tools', '工具', [link('/cli', 'CLI')]),
            ],
          },
        ],
      }],
    }],
  }
}

/**
 * 指针进入第 index 个 part。派两下：pointerenter 给直接装在节点上的处理器（Vue、WC 与 React 改装成原生监听器的部件），
 * 冒泡的 pointerover 给 React 留在合成事件里的那几个（React 的 onPointerEnter 由它推出来）
 */
function hoverPart(part: string, index = 0): StepWithExpect {
  return {
    kind: 'raw',
    why: 'Step 没有悬停这一档；侧向弹出的子级靠悬停弹出与收起，绕不过去',
    run: async ({ doc, flush }) => {
      const el = doc.querySelectorAll<HTMLElement>(`[data-scope="navigation-menu"][data-part="${part}"]`)[index]
      if (!el)
        throw new Error(`找不到第 ${index} 个 ${part}`)
      el.dispatchEvent(new Event('pointerover', { bubbles: true }))
      el.dispatchEvent(new Event('pointerenter'))
      await flush()
    },
  }
}

/** 悬停某个 trigger。Step 里没有"悬停"这一档，只能自己派事件。 */
function hover(index: number): StepWithExpect {
  return {
    kind: 'raw',
    why: 'Step 没有悬停这一档；指针进入是本组件展开的主要入口，绕不过去',
    run: async ({ doc, flush }) => {
      const el = doc.querySelectorAll<HTMLElement>(TRIGGER)[index]
      if (!el)
        throw new Error(`找不到第 ${index} 个 trigger`)
      // 派裸事件而不是 PointerEvent：无头 DOM 里指针事件没有默认构造语义，连接层只看事件类型
      el.dispatchEvent(new Event('pointerenter'))
      await flush()
    },
  }
}

export const navigationMenuSuite: ConformanceSuite = {
  component: 'navigation-menu',
  anatomy: navigationMenuAnatomy,
  keyboard: navigationMenuKeyboard,
  fixture: menuTree(),
  cases: [
    {
      name: '默认收起：面板常挂带 hidden，trigger 的 aria 显式为 false',
      spec: { apg: APG },
      initial: {
        order: [
          'root',
          'list',
          'item[0]',
          'trigger[0]',
          'content[0]',
          'link[0]',
          'item[1]',
          'trigger[1]',
          'content[1]',
          'link[1]',
          'item[2]',
          'trigger[2]',
          'content[2]',
          'link[2]',
          'indicator',
          'viewport',
        ],
        counts: { root: 1, list: 1, item: 3, trigger: 3, content: 3, link: 3, indicator: 1, viewport: 1 },
        parts: {
          // 写死 ltr 会切断从 RTL 祖先继承来的方向，作者没给就不该出现 dir
          'root': { 'aria-label': 'Main navigation', 'data-orientation': 'horizontal', 'data-state': 'closed', 'dir': null },
          'list': { 'data-orientation': 'horizontal', 'aria-orientation': null, 'role': null },
          'trigger[0]': {
            'type': 'button',
            'aria-expanded': 'false',
            'aria-disabled': 'false',
            'data-state': 'closed',
            'data-value': 'products',
            'data-disabled': null,
            // 不做 roving tabindex：每个 trigger 都留在 Tab 序列里，面板才 Tab 得进去
            'tabindex': null,
            // 入口归 Collection Item 展开路径 / 打开中：家族按 nav 语境给面与按压时间线；收着的入口不在路径上
            'data-xh-collection-item': '',
            'data-xh-collection-size': 'md',
            'data-xh-collection-context': 'nav',
            'data-in-path': null,
          },
          'content[0]': { 'role': 'group', 'hidden': '', 'data-state': 'closed' },
          'content[2]': { hidden: '' },
          // 面板里的链接归 Collection Item 导航当前（nav 语境）；不报 aria-selected，当前页由家族按 data-current 画
          'link[0]': { 'data-xh-collection-item': '', 'data-xh-collection-size': 'md', 'data-xh-collection-context': 'nav', 'aria-current': null, 'data-current': null, 'aria-selected': null },
          'indicator': { 'aria-hidden': 'true', 'hidden': '' },
          'viewport': { 'hidden': '', 'data-state': 'closed' },
        },
      },
    },
    {
      name: 'aria-controls / aria-labelledby 按 value 逐对互指',
      spec: { apg: APG },
      initial: {
        parts: {
          'trigger[0]': { 'id': '@self', 'aria-controls': '@part(content[0])' },
          'trigger[1]': { 'id': '@self', 'aria-controls': '@part(content[1])' },
          'trigger[2]': { 'id': '@self', 'aria-controls': '@part(content[2])' },
          'content[0]': { 'id': '@self', 'aria-labelledby': '@part(trigger[0])' },
          'content[2]': { 'id': '@self', 'aria-labelledby': '@part(trigger[2])' },
        },
      },
    },
    {
      name: 'defaultValue：只有那一项的面板露出来，viewport 跟着现身',
      spec: { apg: APG },
      props: { defaultValue: 'docs' },
      initial: {
        parts: {
          'root': { 'data-state': 'open' },
          'trigger[0]': { 'aria-expanded': 'false', 'data-state': 'closed', 'data-in-path': null },
          // 展开着的那一张投影 data-in-path，家族按它给与 hover 同档的中性面
          'trigger[1]': { 'aria-expanded': 'true', 'data-state': 'open', 'data-in-path': '' },
          'content[0]': { hidden: '' },
          'content[1]': { 'hidden': null, 'data-state': 'open' },
          'content[2]': { hidden: '' },
          'viewport': { 'hidden': null, 'data-state': 'open' },
        },
      },
    },
    {
      name: '点 trigger 立即展开，不走延时；再点一次收起',
      spec: { apg: APG },
      steps: [
        {
          kind: 'click',
          part: 'trigger[1]',
          expect: {
            parts: {
              'trigger[1]': { 'aria-expanded': 'true' },
              'content[1]': { hidden: null },
            },
            events: [{ type: 'value-change', detail: { value: 'docs' } }],
          },
        },
        {
          kind: 'click',
          part: 'trigger[1]',
          expect: {
            parts: {
              'trigger[1]': { 'aria-expanded': 'false' },
              'content[1]': { hidden: '' },
            },
            events: [{ type: 'value-change', detail: { value: null } }],
          },
        },
      ],
    },
    {
      name: 'Enter 展开：吞掉按钮的默认激活，不会被随后合成的 click 当场关掉',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.toggle'],
      steps: [
        { kind: 'focus', part: 'trigger[0]' },
        {
          kind: 'key',
          key: 'Enter',
          expect: {
            activeElement: { part: 'trigger[0]', exact: true },
            parts: {
              'trigger[0]': { 'aria-expanded': 'true' },
              'content[0]': { hidden: null },
            },
            events: [{ type: 'value-change', detail: { value: 'products' } }],
          },
        },
      ],
    },
    {
      name: '悬停 trigger：等满 openDelay 才展开',
      spec: { apg: APG },
      props: { openDelay: HOLD_DELAY },
      steps: [
        hover(1),
        {
          // 展开是延时来的，得等它真的到点（settle 只等可观察的 DOM 事实，不裸睡）
          kind: 'settle',
          until: { attr: { part: 'content[1]', name: 'hidden', value: null } },
          expect: {
            parts: {
              'trigger[1]': { 'aria-expanded': 'true' },
              'content[0]': { hidden: '' },
            },
            events: [{ type: 'value-change', detail: { value: 'docs' } }],
          },
        },
      ],
    },
    {
      name: '已经展开着再悬停别处：当场换一项，不再等一遍延时',
      spec: { apg: APG },
      // 延时故意设得很长：真要重新计时的话，这一步之后面板绝不会已经换过去
      props: { defaultValue: 'products', openDelay: 5000 },
      steps: [
        {
          ...hover(2),
          expect: {
            parts: {
              'trigger[0]': { 'aria-expanded': 'false' },
              'trigger[2]': { 'aria-expanded': 'true' },
              'content[0]': { hidden: '' },
              'content[2]': { hidden: null },
            },
            events: [{ type: 'value-change', detail: { value: 'company' } }],
          },
        },
      ],
    },
    {
      name: 'Escape：收起并把焦点归还对应 trigger（面板一 hidden，焦点不还就掉回文档根部）',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.escape'],
      props: { defaultValue: 'products' },
      steps: [
        { kind: 'focus', part: 'link[0]' },
        {
          kind: 'key',
          key: 'Escape',
          expect: {
            activeElement: { part: 'trigger[0]', exact: true },
            parts: {
              'trigger[0]': { 'aria-expanded': 'false' },
              'content[0]': { hidden: '' },
            },
            events: [{ type: 'value-change', detail: { value: null } }],
          },
        },
      ],
    },
    {
      name: 'ArrowRight / ArrowLeft 在 trigger 之间走，尽头回绕',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.next', 'navigation-menu.kbd.prev'],
      steps: [
        { kind: 'focus', part: 'trigger[0]' },
        { kind: 'key', key: 'ArrowRight', expect: { activeElement: { part: 'trigger[1]', exact: true } } },
        { kind: 'key', key: 'ArrowLeft', expect: { activeElement: { part: 'trigger[0]', exact: true } } },
        { kind: 'key', key: 'ArrowLeft', expect: { activeElement: { part: 'trigger[2]', exact: true } } },
      ],
    },
    {
      name: 'Home / End 跳到首尾 trigger',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.first', 'navigation-menu.kbd.last'],
      steps: [
        { kind: 'focus', part: 'trigger[1]' },
        { kind: 'key', key: 'End', expect: { activeElement: { part: 'trigger[2]', exact: true } } },
        { kind: 'key', key: 'Home', expect: { activeElement: { part: 'trigger[0]', exact: true } } },
      ],
    },
    {
      name: '横排里的上下键不归导航管：焦点不动，放行给页面滚动与读屏',
      spec: { apg: `${APG}#kbd_label` },
      steps: [
        { kind: 'focus', part: 'trigger[0]' },
        { kind: 'key', key: 'ArrowDown', expect: { activeElement: { part: 'trigger[0]', exact: true }, events: [] } },
      ],
    },
    {
      name: 'orientation=vertical：轴向三处一致，ArrowDown 成为下一个',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.next'],
      props: { orientation: 'vertical' },
      steps: [
        { kind: 'focus', part: 'trigger[0]' },
        {
          kind: 'key',
          key: 'ArrowDown',
          expect: {
            activeElement: { part: 'trigger[1]', exact: true },
            parts: {
              root: { 'data-orientation': 'vertical' },
              list: { 'data-orientation': 'vertical' },
              indicator: { 'data-orientation': 'vertical' },
            },
          },
        },
      ],
    },
    {
      // 水平轴按文字方向镜像：rtl 下视觉上的"右"就是序列上的"前一个"
      name: 'dir=rtl：ArrowRight 走上一个',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.prev'],
      props: { dir: 'rtl' },
      steps: [
        { kind: 'focus', part: 'trigger[1]' },
        {
          kind: 'key',
          key: 'ArrowRight',
          expect: {
            activeElement: { part: 'trigger[0]', exact: true },
            parts: { root: { dir: 'rtl' } },
          },
        },
      ],
    },
    {
      name: '禁用条目用 aria-disabled 而非原生 disabled，方向键跳过它',
      spec: { apg: APG },
      covers: ['navigation-menu.kbd.next'],
      fixture: () => menuTree('docs'),
      steps: [
        { kind: 'focus', part: 'trigger[0]' },
        {
          kind: 'key',
          key: 'ArrowRight',
          expect: {
            activeElement: { part: 'trigger[2]', exact: true },
            parts: {
              'trigger[1]': { 'aria-disabled': 'true', 'disabled': null, 'data-disabled': '' },
            },
          },
        },
      ],
    },
    {
      name: '禁用条目点不开',
      spec: { apg: APG },
      fixture: () => menuTree('docs'),
      steps: [
        {
          kind: 'click',
          part: 'trigger[1]',
          expect: {
            parts: { 'trigger[1]': { 'aria-expanded': 'false' }, 'content[1]': { hidden: '' } },
            events: [],
          },
        },
      ],
    },
    {
      name: '面板里的链接被点：导航收起（跳走之后面板还开着会盖住新页面的顶部）',
      spec: { apg: APG },
      props: { defaultValue: 'products' },
      steps: [
        {
          kind: 'click',
          part: 'link[0]',
          expect: {
            parts: { 'content[0]': { hidden: '' }, 'trigger[0]': { 'aria-expanded': 'false' } },
            events: [{ type: 'value-change', detail: { value: null } }],
          },
        },
      ],
    },
    {
      name: '当前页那条链接报 aria-current=page（不是 location：那是页内目录用的）',
      spec: { apg: APG },
      props: { defaultValue: 'products' },
      fixture: (): FixtureNode => ({
        part: 'root',
        tag: 'nav',
        children: [
          {
            part: 'list',
            tag: 'ul',
            children: [{
              part: 'item',
              tag: 'li',
              children: [
                { part: 'trigger', tag: 'button', text: 'products', attrs: { value: 'products' } },
                {
                  part: 'content',
                  attrs: { value: 'products' },
                  children: [
                    { part: 'link', tag: 'a', text: '概览', attrs: { href: '/products', current: '' } },
                    { part: 'link', tag: 'a', text: '定价', attrs: { href: '/pricing' } },
                  ],
                },
              ],
            }],
          },
        ],
      }),
      initial: {
        parts: {
          'link[0]': { 'aria-current': 'page', 'data-current': '' },
          'link[1]': { 'aria-current': null, 'data-current': null },
        },
      },
    },
    {
      // 受控初值给一个真实的项而不是 null：属性只有在/不在两态，harness 遇到 null 会整个跳过
      name: '受控 value：点击只发意图不自改 DOM，宿主写回 value 后才换项',
      spec: { adr: 'controlled-uncontrolled' },
      props: { value: 'products' },
      steps: [
        {
          kind: 'click',
          part: 'trigger[1]',
          expect: {
            parts: {
              'trigger[0]': { 'aria-expanded': 'true' },
              'trigger[1]': { 'aria-expanded': 'false' },
              'content[1]': { hidden: '' },
            },
            events: [{ type: 'value-change', detail: { value: 'docs' } }],
          },
        },
        { kind: 'setProps', props: { value: 'docs' } },
        {
          kind: 'settle',
          until: { attr: { part: 'content[1]', name: 'hidden', value: null } },
          expect: {
            parts: {
              'trigger[0]': { 'aria-expanded': 'false' },
              'trigger[1]': { 'aria-expanded': 'true' },
              'content[0]': { hidden: '' },
            },
            // 宿主写回 value 不再回弹事件
            events: [],
          },
        },
      ],
    },
    {
      name: 'Tab 进入展开的面板：收起的面板带 hidden，整个被跳过',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.tab'],
      props: { defaultValue: 'products' },
      steps: [
        {
          kind: 'raw',
          why: 'Tab 序列是跨节点的事实，逐个部件的属性期望表达不了；jsdom 也不会真的移动焦点',
          run: ({ doc }) => {
            const contents = [...doc.querySelectorAll<HTMLElement>('[data-scope="navigation-menu"][data-part="content"]')]
            if (contents.length !== 3)
              throw new Error(`预期 3 个面板，实际 ${contents.length}`)
            // 展开的那个必须真的没 hidden
            if (contents[0]!.hasAttribute('hidden'))
              throw new Error('展开的面板不该带 hidden：带着的话里面的链接根本进不了 Tab 序列')
            for (const el of contents.slice(1)) {
              if (!el.hasAttribute('hidden'))
                throw new Error('收起的面板必须带 hidden：不带的话 Tab 会走进看不见的链接里')
            }
            // 面板必须紧跟在自己那一项的 trigger 之后：Tab 从 trigger 直接走进面板靠的就是这个
            const trigger = doc.querySelectorAll<HTMLElement>(TRIGGER)[0]!
            if (trigger.nextElementSibling !== contents[0])
              throw new Error('面板须紧跟在同一项的 trigger 之后，否则 Tab 走不进去')
          },
        },
      ],
    },
    {
      name: '面板里的子级：开关与子级容器按 value 逐对互指，收着时容器 hidden、方向标记对读屏隐藏',
      spec: { apg: APG },
      fixture: () => branchTree(),
      props: { defaultValue: 'products' },
      initial: {
        order: [
          'root',
          'list',
          'item[0]',
          'trigger[0]',
          'content[0]',
          'link[0]',
          'branch-trigger[0]',
          'branch-indicator[0]',
          'branch-content[0]',
          'link[1]',
          'link[2]',
          'branch-trigger[1]',
          'branch-indicator[1]',
          'branch-content[1]',
          'link[3]',
          'item[1]',
          'trigger[1]',
          'content[1]',
          'link[4]',
        ],
        parts: {
          'branch-trigger[0]': {
            'id': '@self',
            'type': 'button',
            'data-value': 'frameworks',
            'aria-expanded': 'false',
            'aria-controls': '@part(branch-content[0])',
            'aria-disabled': 'false',
            'data-state': 'closed',
            'disabled': null,
            // 与面板里的链接同一种行：Collection Item 的 nav 语境；展开不算打开中，不投影 data-in-path
            'data-xh-collection-item': '',
            'data-xh-collection-context': 'nav',
            'data-in-path': null,
          },
          'branch-trigger[1]': { 'aria-controls': '@part(branch-content[1])' },
          'branch-indicator[0]': { 'aria-hidden': 'true', 'data-state': 'closed' },
          'branch-content[0]': { 'id': '@self', 'role': 'group', 'aria-labelledby': '@part(branch-trigger[0])', 'data-state': 'closed', 'hidden': '' },
          'branch-content[1]': { 'aria-labelledby': '@part(branch-trigger[1])', 'hidden': '' },
        },
      },
    },
    {
      name: '点开关展开这一枝、再点收起；同一张面板只展开一枝；面板始终开着，不发 value-change',
      spec: { apg: APG },
      fixture: () => branchTree(),
      props: { defaultValue: 'products' },
      steps: [
        {
          kind: 'click',
          part: 'branch-trigger[0]',
          expect: {
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'true', 'data-state': 'open' },
              'branch-indicator[0]': { 'data-state': 'open' },
              'branch-content[0]': { 'hidden': null, 'data-state': 'open' },
              'content[0]': { hidden: null },
            },
            events: [],
          },
        },
        {
          kind: 'click',
          part: 'branch-trigger[1]',
          expect: {
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'false' },
              'branch-content[0]': { hidden: '' },
              'branch-trigger[1]': { 'aria-expanded': 'true' },
              'branch-content[1]': { hidden: null },
            },
            events: [],
          },
        },
        {
          kind: 'click',
          part: 'branch-trigger[1]',
          expect: {
            parts: {
              'branch-trigger[1]': { 'aria-expanded': 'false' },
              'branch-content[1]': { hidden: '' },
              'content[0]': { hidden: null },
            },
            events: [],
          },
        },
      ],
    },
    {
      name: 'Enter / Space 开合子级：吞掉按钮的默认激活，焦点留在开关上',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.branch-toggle'],
      fixture: () => branchTree(),
      props: { defaultValue: 'products' },
      steps: [
        { kind: 'focus', part: 'branch-trigger[0]' },
        {
          kind: 'key',
          key: 'Enter',
          expect: {
            activeElement: { part: 'branch-trigger[0]', exact: true },
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'true' },
              'branch-content[0]': { hidden: null },
            },
            events: [],
          },
        },
        {
          kind: 'key',
          key: 'Space',
          expect: {
            activeElement: { part: 'branch-trigger[0]', exact: true },
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'false' },
              'branch-content[0]': { hidden: '' },
            },
            events: [],
          },
        },
      ],
    },
    {
      name: 'Escape：焦点在子级里先只收这一枝、焦点还给开关；再按一次才收起面板、焦点还给入口',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.branch-escape', 'navigation-menu.kbd.escape'],
      fixture: () => branchTree(),
      props: { defaultValue: 'products' },
      steps: [
        { kind: 'click', part: 'branch-trigger[0]' },
        { kind: 'focus', part: 'link[2]' },
        {
          kind: 'key',
          key: 'Escape',
          expect: {
            activeElement: { part: 'branch-trigger[0]', exact: true },
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'false' },
              'branch-content[0]': { hidden: '' },
              'trigger[0]': { 'aria-expanded': 'true' },
              'content[0]': { hidden: null },
            },
            events: [],
          },
        },
        {
          kind: 'key',
          key: 'Escape',
          expect: {
            activeElement: { part: 'trigger[0]', exact: true },
            parts: {
              'trigger[0]': { 'aria-expanded': 'false' },
              'content[0]': { hidden: '' },
            },
            events: [{ type: 'value-change', detail: { value: null } }],
          },
        },
      ],
    },
    {
      name: '当前页在子级里：展开面板时那一枝跟着展开，打开就看得到自己在哪',
      spec: { apg: APG },
      fixture: () => branchTree({ current: '/react' }),
      steps: [
        {
          kind: 'click',
          part: 'trigger[0]',
          expect: {
            parts: {
              'content[0]': { hidden: null },
              'branch-trigger[0]': { 'aria-expanded': 'true' },
              'branch-content[0]': { hidden: null },
              'branch-trigger[1]': { 'aria-expanded': 'false' },
              'link[2]': { 'aria-current': 'page', 'data-current': '' },
            },
            events: [{ type: 'value-change', detail: { value: 'products' } }],
          },
        },
      ],
    },
    {
      name: '挂载即展开的面板同样按当前页落定子级',
      spec: { apg: APG },
      fixture: () => branchTree({ current: '/cli' }),
      props: { defaultValue: 'products' },
      initial: {
        parts: {
          'branch-trigger[0]': { 'aria-expanded': 'false' },
          'branch-content[0]': { hidden: '' },
          'branch-trigger[1]': { 'aria-expanded': 'true' },
          'branch-content[1]': { hidden: null },
        },
      },
    },
    {
      name: '多级子级：逐层原地展开，每一层只展开一枝；展开同层另一枝时这一枝连同里面的一并收起',
      spec: { apg: APG },
      fixture: () => deepBranchTree(),
      props: { defaultValue: 'products' },
      steps: [
        { kind: 'click', part: 'branch-trigger[0]' },
        { kind: 'click', part: 'branch-trigger[1]' },
        {
          kind: 'click',
          part: 'branch-trigger[2]',
          expect: {
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'true' },
              'branch-trigger[1]': { 'aria-expanded': 'true' },
              'branch-trigger[2]': { 'aria-expanded': 'true' },
              'branch-content[2]': { 'hidden': null, 'data-state': 'open' },
            },
            events: [],
          },
        },
        {
          kind: 'click',
          part: 'branch-trigger[3]',
          expect: {
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'false' },
              'branch-content[0]': { hidden: '' },
              'branch-content[1]': { hidden: '' },
              'branch-content[2]': { hidden: '' },
              'branch-trigger[3]': { 'aria-expanded': 'true' },
              'branch-content[3]': { hidden: null },
            },
          },
        },
      ],
    },
    {
      name: '多级子级的 Escape 一层层往回收：先收焦点所在的那一枝、焦点还给它的开关，最后才收起面板',
      spec: { apg: `${APG}#kbd_label` },
      covers: ['navigation-menu.kbd.branch-escape', 'navigation-menu.kbd.escape'],
      fixture: () => deepBranchTree(),
      props: { defaultValue: 'products' },
      steps: [
        { kind: 'click', part: 'branch-trigger[0]' },
        { kind: 'click', part: 'branch-trigger[1]' },
        { kind: 'focus', part: 'link[2]' },
        {
          kind: 'key',
          key: 'Escape',
          expect: {
            activeElement: { part: 'branch-trigger[1]', exact: true },
            parts: {
              'branch-trigger[1]': { 'aria-expanded': 'false' },
              'branch-content[1]': { hidden: '' },
              'branch-trigger[0]': { 'aria-expanded': 'true' },
            },
            events: [],
          },
        },
        {
          kind: 'key',
          key: 'Escape',
          expect: {
            activeElement: { part: 'branch-trigger[0]', exact: true },
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'false' },
              'content': { hidden: null },
            },
            events: [],
          },
        },
        {
          kind: 'key',
          key: 'Escape',
          expect: {
            activeElement: { part: 'trigger', exact: true },
            parts: { content: { hidden: '' } },
            events: [{ type: 'value-change', detail: { value: null } }],
          },
        },
      ],
    },
    {
      name: '当前页在多级子级里：展开面板时它所在的那几层一并展开',
      spec: { apg: APG },
      fixture: () => deepBranchTree({ current: '/i18n' }),
      steps: [
        {
          kind: 'click',
          part: 'trigger',
          expect: {
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'true' },
              'branch-trigger[1]': { 'aria-expanded': 'true' },
              'branch-trigger[2]': { 'aria-expanded': 'true' },
              'branch-content[2]': { hidden: null },
              'branch-trigger[3]': { 'aria-expanded': 'false' },
            },
          },
        },
      ],
    },
    {
      name: '侧向弹出：子级收着不写 hidden、撤出交互与可访问树；点开关弹出，弹出着的那一行投影 data-in-path',
      spec: { apg: APG },
      fixture: () => deepBranchTree(),
      props: { defaultValue: 'products', branchPopout: true },
      initial: {
        parts: {
          'branch-trigger[0]': { 'data-popout': '', 'data-in-path': null, 'aria-expanded': 'false' },
          'branch-indicator[0]': { 'data-popout': '' },
          'branch-content[0]': { 'hidden': null, 'inert': '', 'aria-hidden': 'true', 'data-popout': '', 'data-state': 'closed' },
        },
      },
      steps: [
        {
          kind: 'click',
          part: 'branch-trigger[0]',
          expect: {
            parts: {
              'branch-trigger[0]': { 'aria-expanded': 'true', 'data-in-path': '' },
              'branch-content[0]': { 'inert': null, 'aria-hidden': null, 'data-state': 'open' },
            },
            events: [],
          },
        },
        {
          kind: 'click',
          part: 'branch-trigger[1]',
          expect: {
            parts: {
              'branch-trigger[0]': { 'data-in-path': '' },
              'branch-trigger[1]': { 'aria-expanded': 'true', 'data-in-path': '' },
              'branch-content[1]': { inert: null },
            },
          },
        },
      ],
    },
    {
      name: '侧向弹出：展开面板时子级全部收着，当前页在子级里也不自动弹出',
      spec: { apg: APG },
      fixture: () => deepBranchTree({ current: '/i18n' }),
      props: { branchPopout: true },
      steps: [
        {
          kind: 'click',
          part: 'trigger',
          expect: {
            parts: {
              'content': { hidden: null },
              'branch-trigger[0]': { 'aria-expanded': 'false' },
              'branch-content[0]': { inert: '' },
            },
          },
        },
      ],
    },
    {
      name: '侧向弹出：悬停开关逐层弹出，悬停面板里另一行收起弹出的子级；面板始终开着',
      spec: { apg: APG },
      fixture: () => deepBranchTree(),
      props: { defaultValue: 'products', branchPopout: true },
      steps: [
        hoverPart('branch-trigger', 0),
        { kind: 'settle', until: { attr: { part: 'branch-trigger[0]', name: 'aria-expanded', value: 'true' } } },
        hoverPart('branch-content', 0),
        hoverPart('branch-trigger', 1),
        {
          kind: 'settle',
          until: { attr: { part: 'branch-trigger[1]', name: 'aria-expanded', value: 'true' } },
          expect: { parts: { 'branch-trigger[0]': { 'aria-expanded': 'true' } } },
        },
        hoverPart('link', 0),
        {
          kind: 'settle',
          until: { attr: { part: 'branch-trigger[0]', name: 'aria-expanded', value: 'false' } },
          expect: {
            parts: {
              'branch-trigger[1]': { 'aria-expanded': 'false' },
              'branch-content[0]': { inert: '' },
              'content': { hidden: null },
            },
            events: [],
          },
        },
      ],
    },
    {
      name: '禁用的子级开关用 aria-disabled 而非原生 disabled，点不开',
      spec: { apg: APG },
      fixture: () => branchTree({ disabledBranch: 'frameworks' }),
      props: { defaultValue: 'products' },
      steps: [
        {
          kind: 'click',
          part: 'branch-trigger[0]',
          expect: {
            parts: {
              'branch-trigger[0]': { 'aria-disabled': 'true', 'disabled': null, 'data-disabled': '', 'aria-expanded': 'false' },
              'branch-content[0]': { hidden: '' },
            },
            events: [],
          },
        },
      ],
    },
    {
      name: 'Space / Enter 按住子级开关与触屏按下：投影 data-pressed，抬起、失焦或指针取消撤下',
      spec: { adr: 'press-channel' },
      covers: ['navigation-menu.kbd.press'],
      fixture: () => branchTree(),
      props: { defaultValue: 'products' },
      steps: [
        // 失焦落到另一个入口：落到 body 会叫起根上的 focusout 把面板收掉，那由收起的用例证明
        heldPress('navigation-menu', 'branch-trigger', { value: 'tools', blurTo: '[data-scope="navigation-menu"][data-part="trigger"][data-value="docs"]' }),
      ],
    },
    {
      name: 'Space / Enter 按住与触屏按下：入口与面板链接投影 data-pressed，抬起、失焦或指针取消撤下',
      spec: { adr: 'press-channel' },
      covers: ['navigation-menu.kbd.press'],
      props: { defaultValue: 'docs' },
      steps: [
        // 入口：Space / Enter 会开合面板，入口本身仍在场，按压面随 keyup 撤下；失焦落到另一个入口
        heldPress('navigation-menu', 'trigger', { value: 'products', blurTo: '[data-scope="navigation-menu"][data-part="trigger"][data-value="company"]' }),
        // 面板链接没有 data-value（身份由适配器按实例生成），按展开着的那张面板里的链接找；
        // 链接上 Enter 走原生激活，jsdom 不合成 click，面板不会收起
        heldPress('navigation-menu', 'link', { selector: '[data-scope="navigation-menu"][data-part="content"][data-state="open"] [data-scope="navigation-menu"][data-part="link"]', blurTo: '[data-scope="navigation-menu"][data-part="trigger"][data-value="docs"]' }),
      ],
    },
    {
      name: '禁用入口不进入按压面；整套导航禁用时入口与面板链接都不进',
      spec: { adr: 'press-channel' },
      fixture: () => menuTree('docs'),
      props: { defaultValue: 'products' },
      steps: [
        heldPressIgnored('navigation-menu', 'trigger', '禁用入口不接受按压', { value: 'docs' }),
        { kind: 'setProps', props: { disabled: true } },
        heldPressIgnored('navigation-menu', 'trigger', '整套导航禁用时入口不接受按压', { value: 'products' }),
        // 文档序首条链接就是展开着的 products 面板里的那条
        heldPressIgnored('navigation-menu', 'link', '整套导航禁用时面板链接不接受按压'),
      ],
    },
    {
      name: '作者不写结构：子级里的条目带 children 照样逐层铺开',
      spec: { apg: APG },
      fixture: (): FixtureNode => ({ part: 'root', tag: 'nav', defaultStructure: true }),
      props: {
        collection: [{
          value: 'products',
          label: '产品',
          children: [{ value: 'more', label: '更多', children: [{ value: 'deeper', label: '再往下', children: [{ value: 'print', label: '打印设计器', href: '#print' }] }] }],
        }],
      },
      initial: {
        order: [
          'root',
          'list',
          'item',
          'trigger',
          'content',
          'branch-trigger[0]',
          'branch-indicator[0]',
          'branch-content[0]',
          'branch-trigger[1]',
          'branch-indicator[1]',
          'branch-content[1]',
          'link',
          'indicator',
        ],
        parts: {
          'branch-trigger[1]': { 'aria-controls': '@part(branch-content[1])' },
          'branch-content[1]': { hidden: '' },
        },
      },
    },
    {
      name: '作者不写结构：三端都照 navigationMenuStructure 铺出列表、直达链接、入口与面板（链接与一枝子级）、指示条；换数据按值复用',
      spec: { apg: APG },
      fixture: (): FixtureNode => ({ part: 'root', tag: 'nav', defaultStructure: true }),
      props: { collection: STRUCTURE_COLLECTION },
      initial: {
        order: [
          'root',
          'list',
          'item[0]',
          'link[0]',
          'item[1]',
          'trigger',
          'content',
          'link[1]',
          'branch-trigger',
          'branch-indicator',
          'branch-content',
          'link[2]',
          'indicator',
        ],
        parts: {
          'link[0]': { 'aria-current': 'page' },
          'trigger': { 'aria-expanded': 'false', 'aria-controls': '@part(content)' },
          'content': { hidden: '' },
          'branch-trigger': { 'aria-expanded': 'false', 'aria-controls': '@part(branch-content)' },
        },
      },
      steps: [
        { kind: 'click', part: 'trigger', expect: { parts: { trigger: { 'aria-expanded': 'true' }, content: { hidden: null } } } },
        {
          kind: 'setProps',
          props: { collection: [STRUCTURE_COLLECTION[0], { value: 'about', label: '关于', href: '#about' }] },
          expect: {
            order: ['root', 'list', 'item[0]', 'link[0]', 'item[1]', 'link[1]', 'indicator'],
            parts: { 'link[0]': { 'aria-current': 'page' }, 'link[1]': { 'aria-current': null } },
          },
        },
      ],
    },
  ],
}
