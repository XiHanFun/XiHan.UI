/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { CascaderApi, CascaderBranchLoadSnapshot, CascaderColumnProps, CascaderLevel, CascaderNodeMeta, CascaderPressedPart, CascaderSchema, CascaderSearchResult, CascaderTranslations } from './cascader.types'
import { cascadeState, createPressTracker, dataAttr, focusItem, hasCommandModifier, inlineArrowKeys, isComposingEvent, ITEM_VALUE_ATTR, navIntentFromKey, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { CASCADER_EN_US } from '../locale/en-US'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { connectSelectionTags } from '../shared/collection/selection-tags'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { clearTriggerProps } from '../shared/dom/clear-trigger'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { hiddenInputProps } from '../shared/dom/hidden-input'
import { createRestedEnter, pointerAtRest } from '../shared/dom/pointer-rest'
import { overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { cascaderAnatomy } from './cascader.anatomy'
import {
  cascaderBuildColumns,
  cascaderBuildLevels,
  cascaderIndexNodes,
  cascaderPathKey,
  cascaderPathText,
  cascaderSamePath,
  cascaderStepColumn,
  findCascaderNode,
  isCascaderLazyBranch,
  resolveCascaderCollection,
} from './cascader.columns'
import { CASCADER_DEFAULT_PLACEMENT, CASCADER_DEFAULT_SEPARATOR, findCascaderItemEl } from './cascader.machine'
import {
  cascaderFilterCandidates,
  cascaderResolveSearchHighlight,
  cascaderSearchCandidates,
  cascaderStepSearch,
} from './cascader.search'
import { assertCascaderPath, encodeCascaderPath } from './cascader.value'

const parts = cascaderAnatomy.build()

// 鼠标没动时跳过的悬停展开，等鼠标在条目里真的动了再补
const restedEnter = createRestedEnter()

/** 把机器当下的状态投影成各部件的属性与操作方法；每次渲染重算一遍，只做纯计算，不读 DOM。 */
export function connectCascader<T extends PropTypes>(
  service: Service<CascaderSchema>,
  normalize: NormalizeProps<T>,
): CascaderApi<T> {
  const { state, prop, send, context, refs, scope } = service
  const open = state.get() === 'open'
  const ids = scope.ids('cascader', 'label', 'trigger', 'value-text', 'content', 'input', 'search-list')

  // 有效树：懒分支取回的子项并进来，列、索引与回显都按它算；取数状态回原始节点上查
  const sourceCollection = prop('collection') ?? []
  const loadedChildren = context.get('loadedChildren')
  const collection = resolveCascaderCollection(sourceCollection, loadedChildren)
  const activePath = context.get('activePath')
  const settledColumns = context.get('settledColumns')
  const value = context.get('value')
  const multiple = !!prop('multiple')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  const loading = !!prop('loading')
  // 只读与禁用都改不了选中值，区别在于禁用连浮层都展不开
  const interactive = !disabled && !readOnly
  const loop = prop('loop') ?? true
  const dir = prop('dir') ?? 'ltr'
  const expandOnHover = !!prop('expandOnHover')
  const separator = prop('separator') ?? CASCADER_DEFAULT_SEPARATOR
  const placeholder = prop('placeholder') ?? null
  const stateAttr = open ? 'open' : 'closed'
  // 位置由引擎写进 context，这里只读结果
  const position = context.get('position')
  const placement = position?.placement ?? prop('placement') ?? CASCADER_DEFAULT_PLACEMENT

  // 三份 (collection, activePath) 的纯投影，不得读 DOM：connect 在 render 期求值，此时 DOM 尚不存在。
  // columns 是当下并排开着的列，levels 是写标记用的
  // 静态层，index 覆盖全树（收起的列里那些条目也要产出属性）
  const columns = cascaderBuildColumns(collection, activePath)
  // 懒分支还没取回时它那一列没有条目，静态层里也就没有这一层；补一个空层，作者照 levels 写的列才铺得出来
  const builtLevels = cascaderBuildLevels(collection)
  const levels: CascaderLevel[] = columns.length > builtLevels.length
    ? [...builtLevels, ...columns.slice(builtLevels.length).map(column => ({ level: column.level, items: [] }))]
    : builtLevels
  const index = cascaderIndexNodes(collection)

  // 当下露面的条目：按值取本轮的元信息，不在其中即该被 hidden 收起
  const shown = new Map<string, CascaderNodeMeta>()
  for (const column of columns) {
    for (const item of column.items) shown.set(item.value, item)
  }

  const metaOf = (v: string): CascaderNodeMeta | undefined => shown.get(v) ?? index.get(v)

  // 形态默认落 outline：不写时 root 与 positioner 如实投影同一常量，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'
  const isVisible = (v: string): boolean => shown.has(v)

  // 焦点锚点只认当下露得出面的条目：列被砍掉后条目仍在 DOM 里但已 hidden、不可聚焦
  const rawFocused = context.get('focusedPath')
  const focusedMeta = rawFocused?.length
    ? (() => {
        const hit = shown.get(rawFocused[rawFocused.length - 1]!)
        // 连 path 一起比，value 在两条分支里写重时只比末段会认错条目
        return hit && cascaderSamePath(hit.path, rawFocused) ? hit : undefined
      })()
    : undefined
  const focusedPath = focusedMeta ? [...focusedMeta.path] : null

  const selectedKeys = new Set(value.map(cascaderPathKey))
  // 级联模式下选中态从尾值集聚合得出：父随子勾、部分勾中半选
  const cascadeOn = multiple && !!prop('cascade')
  const cascaded = cascadeOn ? cascadeState(collection, value.map(p => p[p.length - 1]!)) : null
  // 整个控件禁用向下传导到每个条目，条目也能在 collection 里单独禁用
  const isDisabled = (meta: CascaderNodeMeta): boolean => disabled || meta.disabled

  // 多选上限只在不开级联时生效：级联勾选一次带上整枝，对外值的条数又随收敛策略变，上限在那里没有唯一的算法
  const maxSelected = multiple && !cascadeOn ? resolveMaxSelected(prop('maxSelected')) : null
  /** 多选已到上限：没选中的路径加不进去，已选的仍能点掉。 */
  const full = maxSelected != null && value.length >= maxSelected
  const blockedPath = (path: readonly string[]): boolean => full && !selectedKeys.has(cascaderPathKey(path))
  /** 选满后这一条落不了值：它本来能落值（叶子，或开了 changeOnSelect 的分支），而且还没选中。 */
  const blockedByLimit = (meta: CascaderNodeMeta): boolean =>
    (!meta.branch || !!prop('changeOnSelect')) && blockedPath(meta.path)
  /**
   * 行的禁用面：自身禁用，或选满后选不进去的叶子。选不进去的分支不在其列——它照常铺开子列，
   * 里面可能有要点掉的已选项，只把勾选框降级。导航只认自身禁用，这些行方向键照样落得上去。
   */
  const rowOff = (meta: CascaderNodeMeta): boolean => isDisabled(meta) || (!meta.branch && blockedByLimit(meta))
  /** 勾选框的禁用面：按「落不落得了值」，选不进去的分支行还活着，框先降级。 */
  const checkOff = (v: string): boolean => {
    const meta = metaOf(v)
    return !!meta && (isDisabled(meta) || blockedByLimit(meta))
  }

  /**
   * 条目语气：只认 collection 里这一层自己写的那族色，不从父节点继承。
   * 没写时返回 undefined，作者直接写在部件上的 data-tone 原样留着。
   */
  const nodeTone = (v: string | undefined): string | undefined =>
    (v == null ? undefined : metaOf(v)?.tone) ?? undefined
  // 条目是否选中：级联开着看聚合结果，否则看这条路径是否在选中集合里
  const isSelected = (v: string): boolean => {
    // 级联开着：以聚合出的全选集合为准，父随子勾
    if (cascaded)
      return cascaded.checked.has(v)
    const meta = metaOf(v)
    return !!meta && selectedKeys.has(cascaderPathKey(meta.path))
  }
  const isIndeterminate = (v: string): boolean => cascaded?.indeterminate.has(v) ?? false
  // 落在展开路径上：它的子列开着，或它自己就是最后一站
  const isActive = (v: string): boolean => {
    const meta = metaOf(v)
    return !!meta && activePath[meta.level] === v && isVisible(v)
  }

  // 显示文字从 collection 的 label 取，不查活 DOM，没展开过的层也报得出名字
  const valueText = value.length
    ? value.map(path => cascaderPathText(collection, path, separator)).join(', ')
    : null
  const displayText = valueText ?? placeholder ?? ''
  const canClear = interactive && value.length > 0
  const valuePath = value.length ? [...value[0]!] : null

  /** 条目 id。值先编码再拼：aria-labelledby 只认单个 IDREF，值里带空格会把它劈成两截。 */
  const itemId = (v: string): string => scope.partId(cascaderAnatomy.name, `item:${encodeURIComponent(v)}`)
  // 分组标题的 id：group 与 group-label 靠这一个值互相认领
  const groupLabelId = (group: string): string => scope.partId(cascaderAnatomy.name, `group-label:${encodeURIComponent(group)}`)

  /** 懒分支的取数状态；不是懒分支时为 null。 */
  const branchLoadState = (v: string): CascaderBranchLoadSnapshot | null => {
    const node = findCascaderNode(sourceCollection, v, loadedChildren)
    // 找不到节点或不是懒分支：没有取数状态
    if (!node || !(isCascaderLazyBranch(node)))
      return null
    return context.get('branchLoads')[v] ?? { status: 'idle' as const }
  }

  /** 第 level 列是哪个懒分支的子列、它此刻的取数状态；根列、收起的列与非懒分支的子列都是 null。 */
  const columnLoad = (column: CascaderColumnProps): { parent: string, state: CascaderBranchLoadSnapshot } | null => {
    // 根列，或这一列已被收起：不对应任何懒分支
    if (column.level <= 0 || column.level >= columns.length)
      return null
    const parent = activePath[column.level - 1]
    const state = parent == null ? null : branchLoadState(parent)
    return parent != null && state ? { parent, state } : null
  }

  /**
   * 把焦点交给某个条目。落点由 collection 算出，元素在事件那一刻按值现查活 DOM。
   * 展开路径随焦点一并落到这条路径上。
   */
  const focusMeta = (meta: CascaderNodeMeta | null | undefined): void => {
    // 没有落点：什么也不做
    if (!meta)
      return
    focusItem(findCascaderItemEl(refs.get('getContentEl')(), meta.value))
    send({ type: 'ITEM.FOCUS', level: meta.level, value: meta.value })
  }

  /** 列内方向键落点：起点用锚点，禁用条目自动跳过。无锚点时从最后一列的边界进。 */
  const focusBy = (intent: NavIntent): void => {
    const column = columns[focusedMeta?.level ?? columns.length - 1]
    // 当前没有任何一列可走
    if (!column)
      return
    focusMeta(cascaderStepColumn(column.items, focusedMeta?.value ?? null, intent, { loop }))
  }

  /**
   * 确认键与点条目的落点：先认领焦点、把子列铺到这条路径上，再报选中意图。
   * 展开显式发：焦点回落到既有锚点那一拍不带展开，点选的展开只能自己声明。
   * 分支是否落值由机器按 changeOnSelect 判定。
   */
  const activate = (meta: CascaderNodeMeta): void => {
    // 禁用条目：点击与确认键都不处理
    if (isDisabled(meta))
      return
    // 取数失败的懒分支：确认键就是重试，展开路径停在它上面，不落值；只读照样能浏览，也能重试
    if (meta.branch && branchLoadState(meta.value)?.status === 'error') {
      send({ type: 'ITEM.FOCUS', level: meta.level, value: meta.value })
      send({ type: 'ITEM.EXPAND', level: meta.level, value: meta.value })
      send({ type: 'BRANCH.RETRY', value: meta.value })
      return
    }
    if (!interactive)
      return
    send({ type: 'ITEM.FOCUS', level: meta.level, value: meta.value })
    send({ type: 'ITEM.EXPAND', level: meta.level, value: meta.value })
    // 选满了：焦点与子列照常落过去，只是不落值
    if (blockedByLimit(meta))
      return
    send({ type: 'ITEM.SELECT', path: [...meta.path] })
  }

  /** 条目一系（item / item-text / item-indicator）共用的状态标记；禁用面缺省按行的那一份，勾选框另传。 */
  const itemState = (v: string, off?: boolean): Record<string, string | undefined> => {
    const meta = metaOf(v)
    return {
      // 与其余 role=option 组件同一套选中编码。半选并在这一族里，不另发布尔：
      // 级联算出来的 checked 与 indeterminate 互斥（全中即 checked、部分中才 indeterminate），
      // 拆成两个属性只会逼皮肤把两套词汇拼进一条选择器
      'data-state': isIndeterminate(v) ? 'indeterminate' : isSelected(v) ? 'checked' : 'unchecked',
      'data-disabled': dataAttr(off ?? (!!meta && rowOff(meta))),
      // 焦点所在与选中互相独立
      'data-highlighted': dataAttr(!!focusedMeta && focusedMeta.value === v),
      // 落在展开路径上
      'data-in-path': dataAttr(isActive(v)),
    }
  }

  // —— 搜索视图：整条路径连缀过滤，候选替换列视图 ——
  const searchable = !!prop('searchable')
  const inputValue = context.get('inputValue')
  const searching = searchable && inputValue.trim() !== ''
  const searchResults: CascaderSearchResult[] = searching
    ? cascaderFilterCandidates(cascaderSearchCandidates(collection, !!prop('changeOnSelect')), inputValue, prop('filter'))
        .map(candidate => ({
          ...candidate,
          key: cascaderPathKey(candidate.path),
          disabled: candidate.disabled || blockedPath(candidate.path),
        }))
    : []
  // 高亮只落在可选候选上：禁用整条的候选轮不到它；整控件禁用时即使宿主强制保持
  // open，候选也没有虚假的活动项。只读仍可浏览，所以不在这里排除。
  const searchHighlightIndex = disabled
    ? -1
    : cascaderResolveSearchHighlight(searchResults, context.get('searchIndex'))
  const searchItemId = (key: string): string => scope.partId('cascader', `search-item-${key}`)

  // 按压通道：真源是机器 context 里「正被按住的那一个」（条目按 value、候选按路径键记，清空按钮只记部件），
  // 各自合成一份跟踪器；Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 条目自身的禁用只有 connect 知道，随 PRESS.START 带给机器的 canPress 守卫
  const pressedPart = context.get('pressedPart')
  const pressedValue = context.get('pressedValue')
  const press = (part: CascaderPressedPart, value?: string, disabled?: boolean): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedPart') === part && context.get('pressedValue') === (value ?? null),
    onChange: down => send(down ? { type: 'PRESS.START', part, value, disabled } : { type: 'PRESS.END', part, value }),
  })
  // 检索视图里焦点恒在检索框，候选自己收不到按键：Enter 在检索框里按住时，由它替高亮候选进按压通道；
  // 松开按 context 里记着的那一条，高亮在按住期间挪走也松得掉
  const pressSearchHighlighted = (): void => {
    const result = searchResults[searchHighlightIndex]
    // 没有可选候选，或检索框已经替它按住了：不重复进按压通道
    if (!result || context.get('pressedPart') === 'search-item')
      return
    send({ type: 'PRESS.START', part: 'search-item', value: result.key, disabled: result.disabled })
  }
  // 松开检索框替高亮候选按住的那一下
  const releaseSearchHighlighted = (): void => {
    const value = context.get('pressedValue')
    // 只有当下按住的是候选才松，免得误松别的部件
    if (context.get('pressedPart') === 'search-item' && value != null)
      send({ type: 'PRESS.END', part: 'search-item', value })
  }

  /** 搜索结果与列项复用同一份级联聚合；checkedStrategy 只改变值的收敛形态，不改变视觉状态。 */
  const searchItemState = (path: readonly string[]): 'checked' | 'indeterminate' | 'unchecked' => {
    // 级联开着：半选、全选取聚合结果，与列里条目同一份
    if (cascadeOn) {
      const value = path.at(-1)
      // 末段在半选集合里：半选
      if (value != null && cascaded?.indeterminate.has(value))
        return 'indeterminate'
      // 末段在全选集合里：选中
      if (value != null && cascaded?.checked.has(value))
        return 'checked'
      return 'unchecked'
    }
    return selectedKeys.has(cascaderPathKey(path)) ? 'checked' : 'unchecked'
  }

  /** 选中一条候选：与点列内条目同一语义；只读与禁用改不了选中值，禁用整条也不认。 */
  const selectSearchResult = (result: CascaderSearchResult | undefined): void => {
    // 只读 / 禁用、没有候选或候选整条禁用：不选
    if (!interactive || !result || result.disabled)
      return
    send({ type: 'ITEM.SELECT', path: result.path })
  }

  /** 候选高亮走一步，落点与当下不同才发事件。 */
  const highlightSearch = (next: number): void => {
    // 目标合法且与当前高亮不同才发事件
    if (next >= 0 && next !== searchHighlightIndex)
      send({ type: 'SEARCH.HIGHLIGHT', index: next })
  }

  // 读屏与空态占位的文案：实例覆盖并入默认。
  // 两条占位露不露面由 getEmptyProps 按当前视图判定，根列的兜底名字见 getColumnProps
  const translations: CascaderTranslations = resolveTranslations(CASCADER_EN_US, prop('translations'))

  // 多选的已选路径在触发器里排成标签：套的是库里的 tag，截断与 +N 的做法与 Select 同一套。
  // 标签身份是整条路径的比较键；删除钮摘值回到机器，只读与禁用由 tag 挡在钮上
  const pathByKey = new Map(value.map(p => [cascaderPathKey(p), p]))
  const withoutKey = (key: string): string[][] => value.filter(p => cascaderPathKey(p) !== key)
  const selectionTags = connectSelectionTags({
    entries: value.map(p => ({ key: cascaderPathKey(p), label: cascaderPathText(collection, p, separator) })),
    maxTagCount: prop('maxTagCount'),
    overflowTag: translations.overflowTag,
    deleteItem: translations.deleteItem,
    variant,
    tone: prop('tone'),
    size: prop('size'),
    disabled,
    disabledByFieldset: disabledByFieldset(prop),
    readOnly,
    onDelete: key => send({ type: 'VALUE.SET', value: withoutKey(key) }),
  }, normalize)
  const tags = selectionTags.visible.map(tag => ({ path: [...pathByKey.get(tag.key)!], key: tag.key, label: tag.label }))
  const { overflowCount, overflowText } = selectionTags

  return {
    open,
    collection,
    columns,
    // 挂卸只管 content 里的各列与搜索框：positioner、content 与两个占位常驻，aria-controls 始终指得到它
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    levels,
    value,
    valuePath,
    valueText,
    displayText,
    activePath,
    focusedPath,
    multiple,
    disabled,
    readOnly,
    invalid,
    required,
    canClear,
    tags,
    overflowCount,
    maxSelected,
    overflowText,
    searching,
    inputValue,
    searchResults,
    searchHighlightIndex,
    translations,
    isSelected,
    isIndeterminate,
    isActive,
    isVisible,
    branchLoadState,
    columnLoadState: level => columnLoad({ level })?.state ?? null,
    setInputValue: next => send({ type: 'INPUT.CHANGE', value: next }),
    // 展开 / 收起：与当下状态一致就不发事件；展开时落点停在选中项上
    setOpen: (next) => {
      // 目标状态与当前不同才发事件
      if (next !== open)
        send(next ? { type: 'OPEN', focus: 'selected' } : { type: 'CLOSE' })
    },
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    setActivePath: next => send({ type: 'PATH.SET', path: next }),
    select: (path) => {
      assertCascaderPath(path)
      send({ type: 'ITEM.SELECT', path })
    },
    clear: () => send({ type: 'VALUE.CLEAR' }),
    retryBranch: v => send({ type: 'BRANCH.RETRY', value: v }),
    deselect: target => send({ type: 'VALUE.SET', value: withoutKey(cascaderPathKey(target)) }),

    getHiddenInputProps: input => input
      ? normalize.input({
          ...parts['hidden-input'].attrs,
          ...hiddenInputProps({
            name: prop('name'),
            value: encodeCascaderPath(input.path),
            disabled: nativeDisabled,
            form: prop('form'),
          }),
        })
      // 空值占位：hidden 不参与约束校验，写成视觉隐藏的文本输入，required 才拦得住
      : normalize.input({
          ...parts['hidden-input'].attrs,
          'type': 'text',
          'name': prop('name'),
          'form': prop('form'),
          'value': '',
          'required': required || undefined,
          'disabled': nativeDisabled || undefined,
          'tabindex': -1,
          'aria-hidden': true,
          'style': VISUALLY_HIDDEN_STYLE,
        }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-state': stateAttr,
      // 三个视觉轴打在根与 positioner 上，皮肤由这两处往下派发；其余子部件不重复标注
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-required': dataAttr(required),
      'data-loading': dataAttr(loading),
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(disabled),
      'data-required': dataAttr(required),
    }),

    /**
     * 触发按钮与清空按钮的收纳容器，也是描边、底色与聚焦环所在的那一层：
     * 由 Field Chrome 家族画在它身上，size 缺省 md，variant 与 root 同源。
     */
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
    }),

    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      'id': ids.trigger,
      'type': 'button',
      // trigger 用原生 disabled，禁用后不可聚焦也不派 click；只读则仍可聚焦、仍能展开
      'disabled': nativeDisabled || undefined,
      // 按钮扮演 combobox，展开的是若干并排的列表框
      'role': 'combobox',
      'aria-haspopup': 'listbox',
      'aria-expanded': open ? 'true' : 'false',
      // 指向浮层壳而不是某一列，列随展开路径增减
      'aria-controls': ids.content,
      // 名字 = 标签 + 当前值；作者没渲染 label 时只引当前值
      'aria-labelledby': prop('labelled')
        ? `${ids.label} ${ids['value-text']}`
        : prop('ariaLabel') ? `${ids.trigger} ${ids['value-text']}` : ids['value-text'],
      'aria-label': prop('ariaLabel'),
      'aria-invalid': invalid ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'aria-required': required ? 'true' : 'false',
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-placeholder': dataAttr(value.length === 0),
      // 只读仍开得了浮层，改不动的只是选中值；禁用守卫防的是程序化派发
      'onClick': () => {
        // 禁用时点击无效
        if (!disabled)
          send({ type: 'TOGGLE', focus: 'selected' })
      },
      // 触发按钮的键盘：上下键展开并按方向落焦点；Delete / Backspace 清值；Enter / 空格展开
      'onKeydown': (event: KeyboardEvent) => {
        // 禁用：一概不响应
        if (disabled)
          return
        // 纵向轴且不收 Home/End：上下键展开并把焦点落到选中条目的相邻条目
        const intent = navIntentFromKey(event, { axis: 'vertical', home: false })
        // 上下键：展开并把焦点落到对应方向的条目
        if (intent) {
          event.preventDefault()
          send({ type: 'OPEN', focus: intent })
          return
        }
        // 清空钮不占 Tab 位，键盘清空走这里：Delete 清空全部，Backspace 单选清空、多选去掉最后一个
        if (canClear && (event.key === 'Delete' || event.key === 'Backspace')) {
          event.preventDefault()
          // Delete 与单选下的 Backspace 清空全部；多选下的 Backspace 只去掉最后一项
          if (event.key === 'Delete' || !multiple)
            send({ type: 'VALUE.CLEAR' })
          else
            send({ type: 'VALUE.SET', value: value.slice(0, -1) })
          return
        }
        // 吞掉 Enter 与空格，否则按钮的默认激活会再合成一次 click 把浮层关掉。
        // 键盘打开要有可见落点：无选中值时锚定根列首项，有选中仍定位到选中路径末项
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          send({ type: 'OPEN', focus: value.length ? 'selected' : 'first' })
        }
      },
    }),

    getValueTextProps: () => normalize.element({
      ...parts['value-text'].attrs,
      // trigger 的 aria-labelledby 指过来，当前值才进得了可及名字
      'id': ids['value-text'],
      'data-placeholder': dataAttr(value.length === 0),
      'data-disabled': dataAttr(disabled),
    }),

    // 标签行：无选中时整个收起，皮肤据此让 value-text 回来显示占位文字；行怎么排归标签行家族配方
    getTagListProps: () => normalize.element({
      ...parts['tag-list'].attrs,
      'data-xh-tag-list': '',
      // 列表动效接上之前，首帧的标签直接呈现
      'data-instant': dataAttr(!context.get('tagListTracked')),
      'hidden': value.length === 0 || undefined,
      'data-disabled': dataAttr(disabled),
    }),

    // 标签本体就是 tag 的 root（data-scope="tag"），只多一个 data-value 记它代表哪条路径
    getTagProps: ({ value: key }) => ({
      ...selectionTags.tag(key).getRootProps() as Record<string, unknown>,
      'data-value': key,
    }) as T['element'],

    // 折起来的那些合成一枚：也是 tag 的 root，data-count 记折了几枚；没有折起的就整个收起，不留空位
    getOverflowTagProps: () => ({
      ...selectionTags.overflow.getRootProps() as Record<string, unknown>,
      'data-count': String(overflowCount),
    }) as T['element'],

    // 两种标签的文字都落在 tag 的 label 上，截断规则挂在那一层
    getTagLabelProps: () => selectionTags.overflow.getLabelProps(),

    // 删除钮就是所在标签那份 tag 的 close-trigger：可及名、禁用与点按都由 tag 给
    getItemDeleteTriggerProps: ({ value: key }) => selectionTags.tag(key).getCloseTriggerProps(),

    getIndicatorProps: () => normalize.element({
      // 有值时清空钮顶上来，箭头让位：两个图标并排堆在框里，用户分不清点哪个
      'data-clearable': dataAttr(canClear),
      ...parts.indicator.attrs,
      'data-xh-glyph': '',
      'aria-hidden': true,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
    }),

    // 清空钮走 Action Control 的 field-inset ghost 档：字段底是 canvas，透明 → 悬停 100 → 按下 200，按 has-value 显隐
    getClearTriggerProps: () => {
      const handlers = press('clear-trigger')
      return normalize.button({
        ...parts['clear-trigger'].attrs,
        // 清空钮不进 Tab 序：整个控件只占触发钮一个 Tab 位，读屏仍找得到它
        ...clearTriggerProps({
          size: prop('size') ?? 'md',
          hasValue: canClear,
          canClear,
          pressed: pressedPart === 'clear-trigger',
          press: handlers,
          label: translations.clearTrigger,
          // 点清空钮：清值、单独通知 onClear，再把焦点还给触发器
          onClear: () => {
            send({ type: 'VALUE.CLEAR' })
            // 按清空钮这一下单独通知：调用方常要在清空后重新查询，只看值变化分不出是清空还是删光了字
            prop('onClear')?.()
            // 键盘/程序化激活这一路没走 pointerdown，主动把焦点送回 trigger
            refs.get('getTriggerEl')()?.focus()
          },
        }),
      })
    },

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 视觉轴在浮层这一侧再打一次：positioner 被搬到 portal 落点，继承不到根上的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        ...overlayFixedStyle(position),
        ...overlayAvailableSpaceVars('cascader', position, null),
      },
    }),

    // 键盘全在 content 上收口，左右键要跨列走。Escape 归消解层管，不在这里收
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      // 浮层壳只是焦点域与消解层的根节点，列表框语义在每一列上，它自己不承载焦点：
      // 有锚点时 Tab 位归锚点条目，没有锚点时归根列（见 getColumnProps）。
      // 集合为空时连根列都没有条目可停，才由壳自己兜底，否则浮层里一个 Tab 位都不剩
      'tabindex': open && focusedPath == null && collection.length === 0 ? 0 : -1,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-placement': placement,
      // 皮肤据此把列视图让位给候选列表
      'data-searching': dataAttr(searching),
      // 取数在途的播报归浮层壳：两个相位占位自己不带这一位
      'aria-busy': loading ? 'true' : undefined,
      // 根列没有条目（collection 为空）：皮肤据此把列让位给空态占位
      'data-empty': dataAttr(collection.length === 0),
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏，不卸载作者节点
      'hidden': !open || undefined,
      // 浮层内的键盘：Tab 收起；上下与 Home / End 在当前列移动；前进键进子列、后退键回上一列；Enter / 空格确认
      'onKeyDown': (event: KeyboardEvent) => {
        // 收起态按键不改任何东西，守卫防的是程序化派发
        if (!open || disabled)
          return
        // 搜索框里的按键归它自己（光标移动、候选导航都在那儿处理），列导航不抢
        if ((event.target as HTMLElement).closest(parts.input.selector))
          return
        const key = event.key
        // 带 Ctrl/Cmd/Alt 的组合不归浮层管
        if (hasCommandModifier(event))
          return

        // 不 preventDefault，焦点按 Tab 序列自然离开
        if (key === 'Tab') {
          send({ type: 'CLOSE', src: 'tab' })
          return
        }

        // 上下键与 Home/End 只在当前列里走；轴固定 vertical，左右键另有进子列/回上一列的语义
        const intent = navIntentFromKey(event, { axis: 'vertical' })
        // 上下与 Home / End 命中：只在当前列里移动焦点
        if (intent) {
          event.preventDefault()
          focusBy(intent)
          return
        }

        // rtl 下左右键整体对调
        const { forward, backward } = inlineArrowKeys(dir)

        if (key === forward) {
          // 叶子右边没有列，不吞这个键
          if (!focusedMeta?.branch)
            return
          // 展开路径不在焦点条目上（悬停带偏过、或打开落点还没铺列）时先把子列铺到它上面
          if (!cascaderSamePath(activePath, focusedMeta.path)) {
            event.preventDefault()
            send({ type: 'ITEM.EXPAND', level: focusedMeta.level, value: focusedMeta.value })
            return
          }
          // 走到这里子列已经开着
          const child = columns[focusedMeta.level + 1]
          const next = child ? cascaderStepColumn(child.items, null, 'first', { loop }) : null
          // 整列都禁用，进不去也不吞键
          if (!next)
            return
          event.preventDefault()
          focusMeta(next)
          return
        }

        if (key === backward) {
          // 根列左边没有列可回，不吞键
          if (!focusedMeta || focusedMeta.level === 0)
            return
          const parent = shown.get(focusedMeta.path[focusedMeta.level - 1]!)
          // 父条目不在当下露面的列里：没处可退
          if (!parent)
            return
          event.preventDefault()
          // 焦点退回父条目，展开路径随之退到它，原先焦点所在的那一列被砍掉
          focusMeta(parent)
          return
        }

        // Enter / 空格：确认焦点条目（分支展开、叶子落值）
        if (key === 'Enter' || key === ' ') {
          // 没有焦点条目：不处理，也不吞键
          if (!focusedMeta)
            return
          event.preventDefault()
          activate(focusedMeta)
        }
      },
    }),

    getInputProps: () => normalize.input({
      ...parts.input.attrs,
      'id': ids.input,
      'type': 'text',
      'value': inputValue,
      'disabled': nativeDisabled || undefined,
      // 没开 searchable 就整个藏掉，作者不必条件渲染
      'hidden': !searchable || undefined,
      'autocomplete': 'off',
      'autocapitalize': 'none',
      // 字段标签名的是整个控件（trigger 指着它），浮层里这个框只能自带一句
      'aria-label': translations.searchInput,
      // 面板内嵌的搜索框：重置与占位前景走字段家族，下划线与高度由皮肤给
      'data-xh-field-input': '',
      'aria-autocomplete': 'list',
      'aria-controls': ids['search-list'],
      // 没有高亮可指时属性整个缺席
      'aria-activedescendant': searching && searchHighlightIndex >= 0
        ? searchItemId(searchResults[searchHighlightIndex]!.key)
        : undefined,
      'onInput': (event: Event) => {
        send({ type: 'INPUT.CHANGE', value: (event.target as HTMLInputElement).value })
      },
      // 焦点走了就没有「按住」可言：不会再来 keyup
      'onBlur': releaseSearchHighlighted,
      // 松开检索框里的 Enter：结束替高亮候选按住的那一下
      'onKeyUp': (event: KeyboardEvent) => {
        // 只认 Enter 的松开
        if (event.key === 'Enter')
          releaseSearchHighlighted()
      },
      // 检索框的键盘：输入法组合与带修饰键放行；Tab 收起；左右键留给光标；Escape 先清词；列视图下上下键把焦点交给列；候选视图下上下与 Home / End 移动高亮，Enter 选中
      'onKeyDown': (event: KeyboardEvent) => {
        // 组合期间的按键属于输入法候选框，组件一律不接
        if (isComposingEvent(event))
          return
        // 带 Ctrl/Cmd/Alt 的组合不归检索框管，与浮层壳同一条家规
        if (hasCommandModifier(event))
          return
        // 浮层壳把落在检索框里的按键整个让开，Tab 收起只能在这里收口；
        // 不 preventDefault，焦点按 Tab 序列自然离开
        if (event.key === 'Tab') {
          send({ type: 'CLOSE', src: 'tab' })
          return
        }
        // 横向键留给光标；stopPropagation 挡掉 content 的跨列导航
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.stopPropagation()
          return
        }
        if (event.key === 'Escape') {
          // 词非空就先清词回列视图。消解层在 document 捕获期按同一判据分过一次岔，
          // 这一支管的是没挂消解层的宿主
          if (inputValue !== '') {
            event.stopPropagation()
            send({ type: 'INPUT.CHANGE', value: '' })
          }
          return
        }
        // 列视图当下顶着（检索词为空）：上下键把焦点交给列，Home/End 仍归光标
        if (!searching) {
          // 上下键：焦点交回列里
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            event.stopPropagation()
            // 有锚点就落回锚点，没有就按方向进当前列的头尾
            if (focusedMeta)
              focusMeta(focusedMeta)
            else
              focusBy(event.key === 'ArrowDown' ? 'first' : 'last')
            return
          }
          // Home / End 归光标，不让 content 的列导航接走
          if (event.key === 'Home' || event.key === 'End')
            event.stopPropagation()
          return
        }
        // 候选列表顶着：方向键与 Home/End 都走高亮，禁用候选跳过
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          event.stopPropagation()
          highlightSearch(cascaderStepSearch(searchResults, searchHighlightIndex, event.key === 'ArrowDown' ? 1 : -1, loop))
          return
        }
        if (event.key === 'Home' || event.key === 'End') {
          event.preventDefault()
          event.stopPropagation()
          highlightSearch(event.key === 'Home'
            ? cascaderStepSearch(searchResults, -1, 1, false)
            : cascaderStepSearch(searchResults, searchResults.length, -1, false))
          return
        }
        if (event.key === 'Enter') {
          // 没有可选候选（无匹配或整批禁用）就不吞这个键，别让这一下悄无声息地消失
          if (searchHighlightIndex < 0)
            return
          event.preventDefault()
          event.stopPropagation()
          // 长按的重复 keydown 不再进；按住期间高亮候选投影 data-pressed，选中叶子收起时由机器松开
          if (!event.repeat)
            pressSearchHighlighted()
          selectSearchResult(searchResults[searchHighlightIndex])
        }
      },
    }),

    getSearchListProps: () => normalize.element({
      ...parts['search-list'].attrs,
      'id': ids['search-list'],
      'role': 'listbox',
      // role=listbox 必须有可及名字，而这里没有可指的标题部件，只能自带一句
      'aria-label': translations.searchList,
      // 显式输出复选与否，省略时读屏无从区分（与下面的 column 同一条家规）
      'aria-multiselectable': multiple ? 'true' : 'false',
      'hidden': !searching || undefined,
      // 无候选：皮肤据此收掉列表自身的占位，空态由 empty 部件出面
      'data-empty': dataAttr(searchResults.length === 0),
    }),

    // 一条候选的属性：身份是整条路径的比较键，高亮、禁用与选中态都按它在 searchResults 里的位置与状态查
    getSearchItemProps: ({ path }) => {
      const key = cascaderPathKey(path)
      const index = searchResults.findIndex(result => result.key === key)
      const result = index >= 0 ? searchResults[index] : undefined
      const selectionState = searchItemState(path)
      const searchDisabled = disabled || !!result?.disabled
      const handlers = press('search-item', key, !!result?.disabled)
      // 候选行走 Collection Item 的 overlay 语境：悬停 / 高亮 100、按下 200 由家族给，选中只留行尾对号
      return normalize.element({
        ...parts['search-item'].attrs,
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 整条路径末段自己的性质：搜索结果显示的是那一片叶子，语气跟着它走
        'data-tone': nodeTone(path.at(-1)),
        'id': searchItemId(key),
        'role': 'option',
        'aria-selected': selectionState === 'checked' ? 'true' : 'false',
        'aria-checked': cascadeOn
          ? selectionState === 'checked' ? 'true' : selectionState === 'indeterminate' ? 'mixed' : 'false'
          : undefined,
        'aria-disabled': searchDisabled ? 'true' : 'false',
        'data-state': selectionState,
        // 不在当前候选里（词换了）整个藏掉：WC 的候选节点常驻 DOM，靠这条过滤
        'hidden': !searching || index < 0 || undefined,
        'data-highlighted': dataAttr(index >= 0 && index === searchHighlightIndex),
        'data-disabled': dataAttr(searchDisabled),
        // 触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；
        // 键盘那一路由检索框代发（Enter 按住时高亮候选投影同一个属性），候选自己收不到按键
        'data-pressed': dataAttr(pressedPart === 'search-item' && pressedValue === key),
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        'onClick': () => selectSearchResult(result),
        // 指针划过候选：高亮跟着移过去
        'onPointerMove': (event: PointerEvent) => {
          // 候选在当前结果里、还没高亮、且可选才跟；鼠标其实没动（键盘把列表滚走了）的不算
          if (index >= 0 && index !== searchHighlightIndex && !searchDisabled && !pointerAtRest(event))
            send({ type: 'SEARCH.HIGHLIGHT', index })
        },
      })
    },

    // 空态占位：搜索视图看候选、列视图看根列，哪边有条目就藏起来
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      // 空态文字不属于任一 listbox，作为礼貌状态区单独播报。
      'role': 'status',
      'hidden': loading || (searching ? searchResults.length > 0 : collection.length > 0) || undefined,
    }),

    // 在途占位只接管当前视图确实没有候选的首次加载。已有候选或祖先列时保持它们可用，
    // content 上的 aria-busy 已足以表达后台刷新，不再往列尾额外塞一块状态区。
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      'role': 'status',
      // 首次加载的那枚环由加载环配方画，随 data-loading 淡入淡出
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
      'hidden': !(loading && (searching ? searchResults.length === 0 : collection.length === 0)) || undefined,
    }),

    // 浮层底部的操作区：作者往里放「清空」「确定」这类按钮。
    // 它是 content 的子节点、与列并列，列表框语义在每一列上，故不在任何列的拥有关系里，
    // 方向键与列导航也不认它
    getFooterProps: () => normalize.element({
      ...parts.footer.attrs,
      'data-state': stateAttr,
    }),

    // 分组容器：role=group 是 role=listbox 允许拥有的两种子节点之一，条目照常挂在它里面，
    // 方向键按最近的 content 归属条目，隔着分组一样跨列走得到
    getGroupProps: group => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      // 分组标题不是条目，只能靠 aria-labelledby 挂上来
      'aria-labelledby': groupLabelId(group.value),
      'data-disabled': dataAttr(disabled),
    }),

    getGroupLabelProps: group => normalize.element({
      ...parts['group-label'].attrs,
      'id': groupLabelId(group.value),
      'data-disabled': dataAttr(disabled),
    }),

    // 一列的属性：名字、列表框角色与是否收起都随展开路径与懒分支的取数状态变
    getColumnProps: (column) => {
      // 子列的名字取展开它的那个条目；父条目不在任何可见列里时退回组件标题，避免悬空 IDREF
      const above = column.level > 0 ? activePath[column.level - 1] : undefined
      const parent = above != null && isVisible(above) ? above : undefined
      // 懒分支的子列在途或失败时里面还没有条目，只有状态提示与重试钮：它此刻不是列表框，
      // listbox 只许拥有 option 与 group，挂着 status / alert / button 就成了坏结构。取回之后才换回列表框
      const loadStatus = columnLoad(column)?.state.status
      const listbox = loadStatus !== 'loading' && loadStatus !== 'error'
      return normalize.element({
        ...parts.column.attrs,
        // 一列就是一个列表框，条目的 role=option 需要 listbox 容器
        'role': listbox ? 'listbox' : undefined,
        'aria-orientation': listbox ? 'vertical' : undefined,
        // 显式输出复选与否，省略时读屏无从区分
        'aria-multiselectable': listbox ? (multiple ? 'true' : 'false') : undefined,
        'aria-disabled': listbox ? (disabled ? 'true' : 'false') : undefined,
        // 没有父条目可指的列（根列，以及展开路径砍短后收起的那几列）名字与 trigger 同源：
        // 标签 + 当前值。指针打开时焦点歇在根列上，读屏此刻只报得出它的名字与角色；
        // 作者没渲染 label / value-text 时两段都是悬空 IDREF，按 accname 规则整条落空，
        // 名字退回下面那个可写的兜底
        // 不是列表框的那一刻不带名字：没有角色的容器不许命名
        'aria-labelledby': !listbox
          ? undefined
          : parent == null
            ? (prop('labelled') ? `${ids.label} ${ids['value-text']}` : prop('ariaLabel') ? `${ids.trigger} ${ids['value-text']}` : ids['value-text'])
            : itemId(parent),
        'aria-label': listbox && parent == null ? translations.column : undefined,
        'data-level': String(column.level),
        // 懒分支的子列正在取数：读屏据此知道这一列的条目还在路上
        'aria-busy': loadStatus === 'loading' ? 'true' : undefined,
        // 没有锚点条目时（指针打开且无选中值）由根列认领 Tab 位并接住焦点：
        // 它是 role=listbox 且有名字，读屏据此进焦点模式；浮层壳没有角色，接不了这个班。
        // 其余情况一律 -1——可滚动容器会被某些浏览器自动塞进 Tab 序
        'tabindex': open && focusedPath == null && column.level === 0 ? 0 : -1,
        'data-state': stateAttr,
        // 展开路径砍短后右边这些列收起，只加 hidden 不卸载
        'hidden': column.level >= columns.length || undefined,
      })
    },

    // 懒分支那一列里的三块状态：在途、失败提示与重试钮，同一时刻至多露一种
    getBranchLoadingProps: column => normalize.element({
      ...parts['branch-loading'].attrs,
      'role': 'status',
      'data-level': String(column.level),
      'hidden': columnLoad(column)?.state.status !== 'loading' || undefined,
    }),

    getBranchErrorProps: column => normalize.element({
      ...parts['branch-error'].attrs,
      'role': 'alert',
      'data-level': String(column.level),
      'hidden': columnLoad(column)?.state.status !== 'error' || undefined,
    }),

    // 重试钮不占 Tab 位：列里的焦点走条目的 roving，键盘从父条目上按确认键重试
    getBranchRetryTriggerProps: (column) => {
      const load = columnLoad(column)
      return normalize.button({
        ...parts['branch-retry-trigger'].attrs,
        'type': 'button',
        // 一颗文字动作钮：盒、悬停 / 按下与按压、焦点环、禁用面由 Action Control 家族的 text ghost 档给
        'data-xh-action-control': '',
        'data-xh-action-profile': 'text',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'data-disabled': dataAttr(disabled),
        'tabindex': -1,
        'aria-label': translations.retry,
        'data-level': String(column.level),
        'disabled': disabled || undefined,
        'hidden': load?.state.status !== 'error' || undefined,
        // 按下不抢焦点：焦点留在条目上，roving 锚点不丢
        'onPointerDown': (event: PointerEvent) => {
          // 只拦主键按下：不抢焦点，焦点留在条目上
          if (event.button === 0)
            event.preventDefault()
        },
        // 点重试：重新取这一列父分支的子项
        'onClick': () => {
          // 禁用或这一列不是懒分支：不处理
          if (!disabled && load)
            send({ type: 'BRANCH.RETRY', value: load.parent })
        },
      })
    },

    // 一个条目的属性：选中、高亮、展开路径、禁用与取数状态都按 value 在本轮元信息里查
    getItemProps: (item) => {
      const meta = metaOf(item.value)
      const visible = isVisible(item.value)
      const focused = !!focusedMeta && focusedMeta.value === item.value
      const handlers = press('item', item.value, !!meta && rowOff(meta))
      // 列内条目走 Collection Item 的 overlay 语境：悬停 / 高亮 100、按下 200、展开路径的中性面由家族给，
      // 选中只留行尾对号
      return normalize.element({
        ...parts.item.attrs,
        ...itemState(item.value),
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 该条自身的性质；家族据此换字与悬停 / 按下的面，展开路径与选中压过它
        'data-tone': nodeTone(item.value),
        // 导航与选中都以此为条目身份
        [ITEM_VALUE_ATTR]: item.value,
        // 列的 aria-labelledby 要指得到它，每个条目都需要稳定 id
        'id': itemId(item.value),
        'role': 'option',
        // 所在列取自 collection，不从 DOM 嵌套深度反推
        'data-level': meta ? String(meta.level) : undefined,
        // listbox 的选中语义是 aria-selected；未选中也显式输出 false
        'aria-selected': isSelected(item.value) ? 'true' : 'false',
        // 级联勾选是三态：读屏靠 aria-checked 报半选，非级联不输出该属性
        'aria-checked': cascadeOn ? (isSelected(item.value) ? 'true' : isIndeterminate(item.value) ? 'mixed' : 'false') : undefined,
        // 集合条目用 aria-disabled 而非原生 disabled，禁用条目仍要能当方向键的起点
        'aria-disabled': meta && rowOff(meta) ? 'true' : 'false',
        // 分支报「激活它会露出一个列表框」：子列是右边另起的一列，不长在条目里面，
        // 因此走 aria-haspopup 而不是 aria-expanded（option 不收 aria-expanded）。
        // 反向的那半边由子列的 aria-labelledby 指回本条目给出
        'aria-haspopup': meta?.branch ? 'listbox' : undefined,
        // 分支与否只驱动样式，不再进可及树
        'data-branch': dataAttr(!!meta?.branch),
        // 懒分支的取数状态：皮肤与测试据此区分在途、失败与已取回
        'data-load-state': branchLoadState(item.value)?.status,
        'data-loading': dataAttr(branchLoadState(item.value)?.status === 'loading'),
        'data-error': dataAttr(branchLoadState(item.value)?.status === 'error'),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedPart === 'item' && pressedValue === item.value),
        // roving tabindex：整个浮层只有锚点条目留在 Tab 序列内
        'tabindex': focused ? 0 : -1,
        // 这一轮不属于任何一列，常挂在 DOM 里只收起不占位
        'hidden': !visible || undefined,
        // 所在列在展开路径这次改动之前就铺开着：换了一批内容，不重播列的进场（淡入与错开）
        'data-instant': dataAttr(!!meta && meta.level < settledColumns),
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        // 点击条目：确认键同一套落点（展开子列、落值）
        'onClick': () => {
          // 隐藏条目仍在文档中，程序化点击送得到，守卫写在这里值才改不动
          // 条目不在 collection 里，或当下已收起：不处理
          if (!meta || !visible)
            return
          activate(meta)
        },
        // 禁用条目被点到也记锚点，方向键才知道从哪儿起步；展开路径随之落到这条路径上
        'onFocus': () => {
          // 条目获焦：记为焦点锚点
          if (visible && meta)
            send({ type: 'ITEM.FOCUS', level: meta.level, value: meta.value })
        },
        // 悬停展开只改展开路径，不碰焦点；没开 expandOnHover 时整条让开
        'onPointerEnter': (event: PointerEvent) => {
          // 悬停展开只在允许操作、开了 expandOnHover、条目可见且没禁用时才生效
          if (!interactive || !expandOnHover || !meta || !visible || isDisabled(meta))
            return
          // 鼠标其实没动（键盘把列滚走了）：先欠着，展开路径留给键盘
          if (restedEnter.skip(event))
            return
          send({ type: 'ITEM.EXPAND', level: meta.level, value: meta.value })
        },
        // 欠着一次进入、这回鼠标真的动了：补上展开
        'onPointerMove': (event: PointerEvent) => {
          if (interactive && expandOnHover && meta && visible && !isDisabled(meta) && restedEnter.resume(event))
            send({ type: 'ITEM.EXPAND', level: meta.level, value: meta.value })
        },
      })
    },

    getItemTextProps: item => normalize.element({
      ...parts['item-text'].attrs,
      ...itemState(item.value),
      'data-xh-collection-slot': 'text',
    }),

    // 条目的第 2 行：跨 text 槽、走 muted 档，不跟语气
    getItemDescriptionProps: item => normalize.element({
      ...parts['item-description'].attrs,
      ...itemState(item.value),
      'data-xh-collection-slot': 'description',
    }),

    // 行尾那一格：内容由作者给（计数、徽标）。行首归勾选框与展开箭头，这一格才是作者的
    getItemSuffixProps: item => normalize.element({
      ...parts['item-suffix'].attrs,
      ...itemState(item.value),
      'data-xh-collection-slot': 'suffix',
    }),

    // 单选的对号落在家族网格的 indicator 列，显隐由家族按 item 的 aria-selected / data-state=checked 给；
    // 多选换成行首勾选框（check-lead 列），级联半选在方框里画横杠，方框与勾由勾选标记配方画
    getItemIndicatorProps: item => normalize.element({
      ...parts['item-indicator'].attrs,
      ...itemState(item.value, checkOff(item.value)),
      'data-xh-collection-slot': multiple ? 'check-lead' : 'indicator',
      'data-xh-check-mark': multiple ? (isIndeterminate(item.value) ? 'indeterminate' : isSelected(item.value) ? 'checked' : 'unchecked') : undefined,
      'data-xh-check-mark-profile': multiple ? 'box' : undefined,
      'aria-hidden': true,
    }),
  }
}
