/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定义 table 类型契约。

import type { CascadeStrategy, ControlVariant, Direction, MachineSchema, PropTypes, Size } from '@xihan-ui/core'
import type { DragRect, DragTranslations, DropTarget } from '../shared/drag/drag'
import type { CollectionVirtualizer } from '../virtualizer'
import type { CellWidgetLock } from './table.cell-widgets'

/**
 * 焦点模型：缺省（navigation 为 row）是行级 roving tabindex。
 *
 * 表体中只有锚点行 tabindex=0，其余一律 -1；锚点 = focusedRow ?? 首个选中的数据行。
 * 焦点不在表体中时由 body 兜底进入 Tab 序列，它的 onFocus 再把焦点转交给某一行。
 * 左右方向键的语义是展开 / 收起当前行。单元格级导航与格内编辑见 TableNavigation 的 cell。
 */
export type TableFocusModel = 'row-roving-tabindex'

/**
 * 表体的键盘导航粒度：
 * - row（缺省）：焦点只落在行上，上下键走行，左右键展开 / 收起；
 * - cell：照 WAI-ARIA treegrid，焦点可以落在行上，也可以落在格子上。表体仍只占一个 Tab 位，
 *   锚点是一行或一格。焦点在行上时左右键展开 / 收起，已展开或不可展开时右键进到首格、左键回到父行；
 *   在格子上时左右键在格子之间走（首格再按左键回到行），上下键走同一列，Home / End 到本行首末格，
 *   Ctrl + Home / End 到本列首末行。Enter 或 F2 把焦点交给格内第一个可聚焦的控件（格内编辑），
 *   编辑时按键都归控件，Esc 或 F2 退回格子；格内没有控件时 Enter 照旧触发行主操作，带上列 id。
 *   选中、Alt + 方向键换位与改层级、拖动与 row 模式相同。
 */
export type TableNavigation = 'row' | 'cell'

/**
 * 选择模式：
 * - none：整套选择机制关闭。行不报告 aria-selected，两个选择把手都为 aria-disabled，
 *   Space 也不再被表体拦截；
 * - single：一次只选中一行，再次点击可取消（把手是复选框形态，不是单选按钮）；
 * - multiple：复选，root 报告 aria-multiselectable=true，全选把手才生效。
 */
export type TableSelectionMode = 'none' | 'single' | 'multiple'

export type TableSortDirection = 'asc' | 'desc'

/** 排序链的一环。链是有序的：下标即优先级，第一个是主排序字段。 */
export interface TableSortDescriptor {
  id: string
  direction: TableSortDirection
}

/**
 * 选中集合。裸 'all' 表示全部选中，含服务端分页下的跨页全选。
 * 用户一经操作即展开为显式 id 数组，基准是当前可选行，跨页部分的选中随之丢失。
 */
export type TableSelection = string[] | 'all'

/** 全选把手的三态。some 对应 aria-checked='mixed'。 */
export type TableSelectionState = 'unchecked' | 'indeterminate' | 'checked'

/**
 * 列的用途。data 是作者定义的数据列，其余三种由库按需插在最前面。
 *
 * 它们必须占用列号空间：不占用时右侧所有列的 aria-colindex 会整体错位，
 * 这正是使用者手工向 columns 中添加假列的原因。
 */
export type TableColumnKind = 'index' | 'select' | 'expand' | 'data'

/**
 * 列偏好：一份可序列化的状态，描述该表本次的列显示方式。
 *
 * 库只负责把它计算进生效列，存储位置归使用者：存 localStorage、存后端、
 * 随用户设置同步，都是应用的事，把存储通道固化进组件库只会绑定一种后端。
 *
 * 只作用于作者定义的列；前缀列是结构性的，由 `prefixColumns` 决定。
 */
export interface TableColumnPreference {
  /**
   * 列序。列在此处的按此顺序排在前面，未列出的按原顺序跟在后面：
   * 只需把某一列移到最前时不必把全表列一遍。
   */
  order?: string[]
  /** 隐藏的列。隐藏的列整体不进入网格，列号也随之重排（隐藏列不占列号）。 */
  hidden?: string[]
  /** 列宽覆盖，按列 id 取，优先于 `TableColumnDef.width`。 */
  widths?: Record<string, number | string>
  /** 冻结覆盖，优先于 `TableColumnDef.sticky`。 */
  sticky?: Record<string, boolean | 'start' | 'end'>
}

export interface TableColumnPreferenceChangeDetails {
  value: TableColumnPreference
}

/**
 * 列设置区中的一行：列偏好计算之后的列，隐藏的列也在其中。
 *
 * 生效列（`TableApi.columns`）已过滤隐藏的列，而设置区正是把它们放回来的位置；
 * 前缀列不在其中：它们是结构性的，由 `prefixColumns` 决定，不由用户调整。
 */
export interface TableColumnSetting {
  id: string
  label?: string
  /** 在设置区中的位次，0 起算。移位时的落点用它计算。 */
  index: number
  /** 该列当前隐藏。 */
  hidden: boolean
  /** 生效的冻结档：偏好中的覆盖优先，没有则为列定义中的值。 */
  sticky?: boolean | 'start' | 'end'
  /** 生效的列宽：偏好中的覆盖优先，没有则为列定义中的值。 */
  width?: string | number
  sortable: boolean
  resizable: boolean
  reorderable: boolean
  /** 该列当前的排序方向；不参与排序时为 null。 */
  sortDirection: TableSortDirection | null
  /** 该列在排序链里的优先级，1 起算；不参与排序时为 0。 */
  sortPriority: number
  /**
   * 该列的显隐是否仍可修改。
   *
   * 只剩最后一列显示时它为 false：全部隐藏的表是一张没有列的网格，
   * 用户从那里无法再点击任何把手把列放回来。
   */
  toggleable: boolean
}

/** 生效的列：作者定义的列，加上库插在最前面的前缀列。行类型在这里已经擦掉，回调按宽松的记录读。 */
export interface TableColumn extends TableColumnBase {
  kind: TableColumnKind
}

/**
 * 回调与插槽看到的记录类型。行类型宽到说不出有哪些字段时（object、unknown，`h()` 擦掉泛型后就是它）
 * 按缺省的 TableRecord 读：什么字段名都收，字段值是 unknown。
 */
export type TableRecordOf<TRow> = object extends TRow ? TableRecord : TRow

/** 行类型里能当列读的字段名：它的字符串键；宽松的记录什么名字都收（string）。 */
export type TableField<TRow> = Extract<keyof TableRecordOf<TRow>, string>

/** 一个字段的值类型；字段名不在行类型里（宽松的记录）时是 unknown。 */
export type TableFieldValue<TRow, K extends string> = K extends keyof TableRecordOf<TRow> ? TableRecordOf<TRow>[K] : unknown

/**
 * 列定义的全部字段。TRow 是行（记录）的类型，TValue 是这一列读到的字段值的类型；
 * 作者写列定义用 TableColumnDef，它按这三种列把 id、field 与 children 收窄。
 */
export interface TableColumnBase<TRow extends object = TableRecord, TValue = unknown> {
  /**
   * 全表唯一：既是 DOM 身份（data-value），也是排序链与列号索引的键。
   * 数据驱动模式下没写 field 时它也是记录里的字段名：给了行类型时只能写它的字段，写错编译即报错。
   */
  id: string
  /**
   * 数据驱动模式下这一列读记录里的哪个字段，缺省即列 id。列 id 想另起名字（同一个字段铺两列）时写在这里；
   * 写 null 是不读字段的列（操作列、由几个字段拼出来的列），格子的文字靠 format 或 cell 插槽，排序与筛选靠 compare / filter。
   */
  field?: TableField<TRow> | null
  /** 展示名。只供调用方渲染，不作为可及名。 */
  label?: string
  /** 可排序：提供后才产出 aria-sort，排序把手也才响应按键与点击。 */
  sortable?: boolean
  /**
   * 横向冻结（左右滚动时该列固定），写为条目上的 data-frozen。true 等于 'start'（固定在行首侧），'end' 固定在行尾侧。
   * 与表头吸顶的 data-fixed 是两件事：那是布尔，这个带方向，同名会使 [data-fixed] 一条选择器命中两种语义。
   * 同侧有多列吸附时，连接层按前面各列的宽度累加出偏移，写入 --xh-table-sticky-inset：
   * 数字列宽直接累加，不是数字（没写、百分比、fr 这类）的列取挂载后实测的列头宽度，量到之前该侧从该列起暂时贴边。
   */
  sticky?: boolean | 'start' | 'end'
  /**
   * 列宽。数字按 px 处理，字符串原样写入内联 inline-size。它是伸缩的基准：表格比各列之和宽时
   * 与其余列一起分剩余空间，窄时一起收；要定宽就把 minWidth / maxWidth 写成与它同一个数。
   */
  width?: string | number
  /**
   * 列宽下限（px）：布局里伸缩时不窄过它，拖动改宽也不窄过它。
   * 未提供时布局下限是皮肤的 --xh-table-cell-min-w，拖动下限是 TABLE_COLUMN_MIN_WIDTH。
   */
  minWidth?: number
  /** 列宽上限（px）：布局里伸缩时不宽过它，拖动改宽也不宽过它。未提供时不封顶。 */
  maxWidth?: number
  /** 该列的宽度可以拖动修改。提供后才产出改宽把手。 */
  resizable?: boolean
  /**
   * 表头分组：给了 children 即为分组列，只在表头占一格、横跨它全部叶子列，不进列号空间，
   * 也不承载数据、排序、改宽与冻结。叶子列才是生效列；嵌套几层表头就有几行，
   * 较浅的叶子列（含前缀列）的列头纵向跨到最后一行。分组内的叶子列都要给出宽度，
   * 分组那一格的宽度才能按叶子列之和算准。
   */
  children?: TableColumnDef<TRow>[]
  /**
   * 该列可以拖动换位。提供后才产出拖拽把手：每个把手都是一个 Tab 位，
   * 未声明的表格不承担该代价。
   *
   * 不可拖动的列与冻结列一样是屏障：跨过它落下会把它挤走，而作者已声明该列不动。
   */
  reorderable?: boolean
  /**
   * 列内容的对齐方向，写为列头与数据格上的 data-align。
   * 不提供时由皮肤决定（默认 start）。
   */
  align?: 'start' | 'center' | 'end'
  /**
   * 行表头列：表体与脚注里这一列的格子写 role="rowheader"，读屏报某一格时连着念出它所在行的表头
   * （交叉表的行维度、分组标签、合计行的标题格）。列头不受影响，仍是 columnheader；合并格的起点跟着所在的列走。
   *
   * 给函数时按行决定：表体里这一列的格子问一次，入参是行定义与它在可见数据行里的序号（0 起算，与 cellSpan 的
   * rowIndex 相同），返回 true 才报 rowheader。分组报表只让组头行与小计行的分组格报行表头，明细行照旧是 gridcell。
   * 表尾格子没有行定义，函数不调用，按行表头处理。
   */
  rowHeader?: boolean | ((row: TableRowDef, rowIndex: number) => boolean)
  /**
   * 数据驱动模式（给了 data）下这一列的升序比较，两条记录比大小：负数排前、正数排后。降序由表格倒过来用。
   * 不给时按这一列的字段值比：数字与日期按大小，其余按字符串（数字串按数值序），空值无论升降都排最后。
   * 只在列声明了 sortable 时用到。
   */
  compare?: (a: TableRecordOf<TRow>, b: TableRecordOf<TRow>) => number
  /**
   * 数据驱动模式下的筛选项：给了它，列头铺一颗筛选钮，点开是一组勾选项；勾了几项就只留下命中的行，
   * 一项都不勾即不筛。勾选值存在 filterValue 里，按列 id 分开。
   */
  filterOptions?: TableFilterOption[]
  /** 数据驱动模式下这一列的筛选形态，缺省 multiple，见 TableFilterMode。 */
  filterMode?: TableFilterMode
  /**
   * 数据驱动模式下一条记录是否命中这一列的筛选值（values 至少一项）。
   * 不给时把这一列的字段值转成字符串，在 values 里即命中；字段是数组时有一项在里面就算。
   * 自定义面板（filterMode 为 custom）的筛选值由作者编码，命中靠它来判。
   */
  filter?: (record: TableRecordOf<TRow>, values: readonly string[]) => boolean
  /**
   * 这一列的格子单行省略：放不下的字收成省略号，格子写 data-truncate。指针移进格子时量一次，
   * 真被裁掉了才把整段文字交给平台的原生提示（title），移出即撤；读屏照旧念全文。
   */
  truncate?: boolean
  /**
   * 数据驱动模式下格子里显示的文字，value 是这一列的字段值（不读字段的列恒为 undefined）。
   * 不给时把字段值转成字符串，空值显示为空。要放图标、徽标这类内容时改用 cell 插槽。
   */
  format?: (value: TValue, record: TableRecordOf<TRow>) => string
}

/**
 * 列定义（`columns` 的元素）。列号（aria-colindex）与列总数（aria-colcount）的唯一事实源，不从 DOM 反推。
 *
 * 四种写法：读一个字段的数据列（id 即字段名）、表头分组（给了 children）、不读字段的列（field: null）、
 * id 另起名字再用 field 指明字段的数据列。TRow 给出行类型时，数据列的 id / field 只能写它的字段，
 * compare、filter 与 format 的参数也按它推断；缺省的 TableRecord 什么名字都收。
 *
 * 另起 id 的那一种排在最后：id 写错时类型检查按它报「缺 field」并列出全部字段名，比报「缺 children」好认。
 */
export type TableColumnDef<TRow extends object = TableRecord>
  = | { [K in TableField<TRow>]: TableColumnBase<TRow, TableFieldValue<TRow, K>> & { id: K, field?: undefined, children?: undefined } }[TableField<TRow>]
    | (TableColumnBase<TRow> & { field?: undefined, children: TableColumnDef<TRow>[] })
    | (TableColumnBase<TRow> & { field: null, children?: undefined })
    | (TableColumnBase<TRow, TableFieldValue<TRow, TableField<TRow>>> & { field: TableField<TRow>, children?: undefined })

/** 数据驱动模式下一条记录的缺省类型：字段名 → 值。没给行类型时用它，什么字段名都收。 */
export type TableRecord = Record<string, unknown>

/** 列头筛选菜单里的一项。label 缺省取 value。 */
export interface TableFilterOption {
  value: string
  label?: string
}

/**
 * 列头筛选的形态：
 * - multiple（缺省）：一张勾选型菜单，按 filterOptions 勾任意几项；
 * - single：一张单选型菜单，按 filterOptions 选一项，选完即收起；再选一次已选的那一项就撤掉这一列的筛选；
 * - custom：列头里筛选的那一格交给作者（Vue 的 filter 插槽、React 的 renderFilter、Web Components 宿主直接子节点上的
 *   `slot="filter:<列 id>"`），触发钮与面板都由作者摆，文本、日期、数值区间这类筛选靠它；筛选值仍是字符串数组，命中由列的 filter 判。
 */
export type TableFilterMode = 'multiple' | 'single' | 'custom'

/** 筛选值：列 id → 这一列勾选的值。没有条目或数组为空即这一列不筛。 */
export type TableFilterValue = Record<string, string[]>

export interface TableFilterValueChangeDetails {
  value: TableFilterValue
}

export interface TablePageChangeDetails {
  value: number
}

export interface TablePageSizeChangeDetails {
  value: number
}

/** 指针停在一格上、它的字又真被裁掉了：交给原生提示的那段全文，只记这一格。 */
export interface TableCellHint {
  /** 哪一格：表体格子是 `行 id + 列 id`，表尾格子是 `第几行表尾 + 列 id`，由连接层拼。 */
  cell: string
  text: string
}

/**
 * 行定义。行序、行号（aria-rowindex）与行总数（aria-rowcount）的唯一事实源；
 * 标记中有而 rows 中没有的行报告不出行号，也进入不了方向键序列。
 */
export interface TableRowDef {
  /** 全表唯一：DOM 身份（data-value）、选中 / 展开集合的元素、连接层查询行的键。 */
  id: string
  /** 行禁用：不可选中也不可展开，但仍可聚焦、仍是方向键的起点，也不计入全选基数。 */
  disabled?: boolean
  /**
   * 可展开：提供后才报告 aria-expanded，左右方向键与展开把手也才识别该行。
   * 只要有一行提供，root 就从 role=grid 改为 role=treegrid。
   * 有子行的行不提供也可展开，展开的是它的子行。
   */
  expandable?: boolean
  /**
   * 父行 id。提供后该行即为该父行的子行，收起父行时它随之隐藏。
   *
   * 有子行的行不再产出详情行：一行不可能同时既展开出子行、又展开出一块详情。
   * 指向不存在的父行时按根行处理，不丢弃该行。
   */
  parentId?: string
}

/**
 * 表头里的一格。多级表头按层给出，每层一行：分组格横跨它的叶子列，较浅的叶子列纵向跨到最后一行，
 * 被纵向跨过的那几层给一条 covered 占位，渲出来保住列宽、对读屏隐藏。
 */
export interface TableHeaderCell {
  /** 叶子列 id 或分组 id。 */
  id: string
  label?: string
  /** 第几行表头，1 起算，即所在表头行的 aria-rowindex。 */
  level: number
  /** 起始列号（aria-colindex），1 起算。 */
  colIndex: number
  colSpan: number
  /** 纵向跨几行表头；只有叶子列会大于 1。 */
  rowSpan: number
  /** 叶子列（生效列之一）；false 为分组格。 */
  leaf: boolean
  /** 被上面某层的叶子列纵向跨过的占位。 */
  covered: boolean
}

/** 单元格合并的询问：这一格是不是合并区的起点、往下往右各跨几格。 */
export interface TableCellSpanDetails {
  row: TableRowDef
  /** 在可见数据行里的序号，0 起算。 */
  rowIndex: number
  column: TableColumn
  /** 在生效列里的序号，0 起算。 */
  columnIndex: number
}

/** 表尾单元格合并的询问：第几行表尾的哪一格是合并区的起点、往下往右各跨几格。 */
export interface TableFooterCellSpanDetails {
  /** 第几行表尾，1 起算，即表尾行写的 level。 */
  level: number
  column: TableColumn
  /** 在生效列里的序号，0 起算。 */
  columnIndex: number
}

/** 合并区的大小。省略即 1；超出表体（或遇到展开的详情行）的部分截掉，表尾的超出表尾行数的部分截掉。 */
export interface TableCellSpan {
  rowSpan?: number
  colSpan?: number
}

/**
 * 挂载后实测的版面，由机器量好写进 context：连接层在渲染期不碰 DOM，
 * 冻结列的偏移与纵向合并格的高度都靠它。
 */
export interface TableLayout {
  /** 列头宽度（px），按列 id（分组格按分组 id）。 */
  columnWidths: Record<string, number>
  /** 行的纵向位置（px，相对 root），按 aria-rowindex；top、bottom 是内容盒的上下沿（已扣掉画在行首、行尾的分隔线）。 */
  rowBoxes: Record<number, { top: number, bottom: number }>
}

/**
 * 横向滚动相对两端的位置，给冻结列的边界提示用：贴着起始端时行首冻结列下面没有被压住的内容，
 * 贴着末端时行尾冻结列下面没有。挂载前与没有横向溢出时两端都贴着。
 */
export interface TableScrollEdges {
  atStart: boolean
  atEnd: boolean
}

/** 可见行序列的元素。展开展平的产物，数据行与详情行都在其中。 */
export interface TableVisibleRow {
  /** 数据行与它的详情行共用同一个 id。 */
  id: string
  /** data = 数据行；expanded = 紧跟其后的详情行，只在展开时出现。 */
  kind: 'data' | 'expanded'
  disabled: boolean
  expandable: boolean
  /** 详情行恒为 true；数据行为可展开且在展开集合中。 */
  expanded: boolean
  /** 可见序，0 起算。连接层加上表头偏移即 aria-rowindex。 */
  index: number
  /** 父行 id；根行为 null。指向不存在的行时按根行计算，与展平的口径一致。 */
  parentId: string | null
  /** 层级，1 起算，直接写入 aria-level。平表恒为 1。 */
  level: number
  /** 同层内序号，1 起算，直接写入 aria-posinset。 */
  posInSet: number
  /** 同层总数，直接写入 aria-setsize。 */
  setSize: number
  /**
   * 大纲编号，如 `1.2.3`。
   *
   * 取的是在父的 children 中的下标而不是可见序：收起某一枝时，
   * 仍在场的行编号一个都不变。取可见序时收起一枝，其后所有行的编号会整体前移。
   */
  outline: string
}

/**
 * 行不可拖动的原因，null 表示可拖动。
 *
 * 两条都是拖动没有意义而不是拖动会出错：
 * - `sorted`：排序链非空时顺序由排序键决定，拖出的新序下一帧就被覆盖；
 * - `virtualized`：只渲染窗口内一段时（接了 `virtualizer`，或宿主自己只渲了一段），
 *   窗口外的行不在 DOM 中，落点无法计算。
 */
export type TableRowReorderReason = 'sorted' | 'virtualized'

export interface TableRowMoveDetails {
  /** 被移动的行。 */
  id: string
  /**
   * 新的父行 id；根层为 null。
   *
   * 表格的树是带 parentId 的扁平数组：结构由 parentId 决定，同层次序由数组先后决定。
   * 因此写回需要两件事：按 ids 重排，再把该行的 parentId 设为该值。
   * 平表下它恒为 null。
   */
  parent: string | null
  /** 在新层级中的位次，0 起算。已经过先移除后插入的修正。 */
  index: number
  /** 已重排的整份行序，可直接写回数据源。 */
  ids: string[]
}

export interface TableSortChangeDetails {
  value: TableSortDescriptor[]
}

export interface TableSelectionChangeDetails {
  value: TableSelection
}

export interface TableExpandedValueChangeDetails {
  value: string[]
}

/** 行主操作：点在数据行上，或焦点在行上按 Enter。 */
export interface TableActionDetails {
  /** 行 id。 */
  value: string
  /** 点在哪一列的格子上（纵向合并格算它的起点行）；键盘触发时为 null。 */
  column: string | null
}

/** 行系部件的声明：只声明行 id，禁用、可展开与行号一律从 rows 查询。 */
export interface TableRowProps {
  value: string
}

/** 列系部件的声明：只声明列 id。可排序、吸附与列宽都从 columns 查询。 */
export interface TableColumnProps {
  value: string
  /**
   * 列头所在的表头行（1 起算）。只在多级表头下需要：同一叶子列在上层是起点、在下层是占位，
   * 分组 id 也按它定位。省略时叶子列取它起始的那一层，分组取它出现的第一处。
   */
  level?: number
}

/** 表头行的声明：多级表头下写明第几行，1 起算；省略即第 1 行。 */
export interface TableHeaderRowProps {
  level?: number
}

/** 表尾行的声明：多行表尾下写明第几行，1 起算；省略即第 1 行。 */
export interface TableFooterRowProps {
  level?: number
}

/**
 * 单元格的声明：value 是列 id（列号由它计算）。
 * row 只在表体单元格上提供，用于跟随行绘制选中底色；表头与脚注的格子省略即可。
 */
export interface TableCellProps {
  value: string
  row?: string
  /** 表尾里的格子所在的第几行表尾，1 起算；写了才按 footerCellSpan 合并。表体格子不写。 */
  footer?: number
  /** 跨列数，从 value 所在列向后计算；详情行中的格子整行铺开依靠它。1 与省略同义。 */
  colSpan?: number
}

/**
 * 接了按压通道的部件键：单颗的记部件名，逐行 / 逐列的带上行 id 或列 id。
 * 多部件共用一个机器，同一时刻只有一个在按着，按键比对投影。
 */
export type TablePressedKey
  = | 'select-all'
    | 'load-more'
    | `row-select:${string}`
    | `column-visibility:${string}`
    | `expand:${string}`
    | `row:${string}`
    | `sort:${string}`

/**
 * TRow 是数据驱动模式下记录的类型，只收窄 columns、data 与 rowKey 三项；机器自己按缺省的 TableRecord 跑，
 * 适配器在根组件上按 data 的元素类型推断它，交给机器时擦掉。
 */
export interface TableSchema<TRow extends object = TableRecord> extends MachineSchema {
  props: {
    /**
     * 作者渲染了 caption 部件时置真，由适配器统计而不是判断标题文字是否有值。
     * 为假时根不输出 aria-labelledby：指向未渲染的 id 是无效引用，作者写在根上的 aria-label / aria-labelledby 也会被它压住。
     */
    captioned?: boolean
    /** 列定义，列号与列总数的唯一事实源。默认为空表。 */
    columns?: TableColumnDef<TRow>[]
    /** 行定义，行序与行号的唯一事实源。默认为空表。给了 data 时不再读它，行定义由 data 推出。 */
    rows?: TableRowDef[]
    /**
     * 数据驱动模式：给了它，表格自己按排序链、筛选值与页码算出当前页的记录，行定义随之推出（rows 不再读）。
     * 列 id 即记录里的字段名（或列的 field）；不写结构时按标准结构铺出表头、表体与空态，格子的文字取 format 或字段值。
     * 服务端排序、筛选与分页这类只交一页数据进来的表格开 remote。
     */
    data?: readonly TRow[]
    /**
     * 远程模式：data 就是服务端排好、筛好、切好的这一页，表格不再自己排序、筛选与切页，原样铺出；
     * 排序钮、筛选菜单与分页照常可用，只改写排序链、筛选值、页码与每页条数并发出 onSortChange / onFilterValueChange /
     * onPageChange / onPageSizeChange，取数归宿主。开了 pagination 时页数按 recordCount 算。只在数据驱动模式下生效，缺省 false。
     */
    remote?: boolean
    /** 远程模式下服务端报的总条数（筛过之后的），分页按它算页数；缺省取 data 的条数。本地模式不读它。 */
    recordCount?: number
    /** 数据驱动模式下记录的行 id：字段名或取值函数，缺省取 id 字段；记录里没有时退回它在 data 里的下标。 */
    rowKey?: TableField<TRow> | ((record: TableRecordOf<TRow>) => string)
    /** 筛选值（列 id → 勾选的值）。提供即受控：写入只发 onFilterValueChange。只在数据驱动模式下参与计算。 */
    filterValue?: TableFilterValue
    defaultFilterValue?: TableFilterValue
    /**
     * 数据驱动模式下分页：按 page 与 pageSize 切出当前页，表后铺一组分页按筛过的总条数算页数。
     * 筛选值一变回到第 1 页；数据变短时页码夹到最后一页。远程模式下不切片，页数按 recordCount 算。
     */
    pagination?: boolean
    /** 非受控初始页码，默认 1。 */
    defaultPage?: number
    /** 排序链。提供即受控：cell 直读 prop，写入只发 onSortChange 不落内部值。 */
    sort?: TableSortDescriptor[]
    defaultSort?: TableSortDescriptor[]
    /** 选中集合。提供即受控，语义同上。 */
    selection?: TableSelection
    defaultSelection?: TableSelection
    /** 展开集合。提供即受控，语义同上。 */
    expandedValue?: string[]
    defaultExpandedValue?: string[]
    /**
     * 非受控的初始展开：展开全部可展开的行——有子行的，与声明了 expandable 的（详情行）。
     * 挂载时 rows 还是空的（数据晚到），等第一份非空的到了再展开，之后不再跟随。
     * 同时给了 defaultExpandedValue 时以它为准；受控（给了 expandedValue）时无效。
     */
    defaultExpandAll?: boolean
    /** 默认 none：未声明则没有选择机制，行也不报告 aria-selected。 */
    selectionMode?: TableSelectionMode
    /**
     * 与 Virtualizer 的正式接线口（Virtualizer 的 `collectionVirtualizer`）：count 必须等于可见数据行的条数，
     * 每个虚拟条目装一行数据行（展开的详情行跟在同一个条目里）。接上后上下键与 Home / End 按完整行序计算，
     * 落点不在窗口里时先把它滚进来再交焦点；行号照旧按完整行序报；行拖动换位不可用（窗口外的行没有落点）。
     */
    virtualizer?: CollectionVirtualizer
    /**
     * 单元格合并（与 antd 的 spanMethod 同一种写法）：逐格询问，返回合并区的大小。
     * 表格按它算出起点格的 aria-rowspan / aria-colspan：同一行里被横向合并的格子不渲染（hidden），
     * 下面被纵向跨过的行在那一列留一格占位保住列宽、对读屏隐藏。作者照常逐格渲染，由连接层决定谁显谁藏。
     * 合并只在可见数据行之间，遇到展开的详情行截断。焦点仍是行级：上下键逐行走，合并格随它的起点行读出。
     */
    cellSpan?: (details: TableCellSpanDetails) => TableCellSpan | null | undefined
    /**
     * 表尾单元格合并，与 cellSpan 同一种写法：逐格询问第几行表尾的哪一格，返回合并区的大小。
     * 起点格报 aria-colspan / aria-rowspan，同一行里被横向合并的格子不渲染（hidden），下面的表尾行里被纵向跨过的
     * 在那一列留一格占位、对读屏隐藏。纵向只在表尾行之间，不跨进表体。表尾格子须写明所在的第几行（getCellProps 的 footer）。
     */
    footerCellSpan?: (details: TableFooterCellSpanDetails) => TableCellSpan | null | undefined
    /**
     * 树形表（行声明了 parentId）在 multiple 下父子级联勾选，与 Tree 的 cascade 同一套算法：
     * 勾父整枝传导、子全勾父勾、部分勾选的父行把手显示半选，禁用行的子树整棵冻结。
     * 级联下不接 Shift 范围选。默认 false；平表与 single 下无效。
     */
    cascade?: boolean
    /**
     * 声明这是一棵树，不必等某一行带上 parentId：根节点报 treegrid、行写 aria-level，
     * Alt + 左右键改层级归表格，任何一行都能接受「放进去」（仍经 allowRowDrop 把关），
     * 叶子行不写 aria-expanded。缺省 false：按行有没有 parentId 推断。
     */
    tree?: boolean
    /** 级联下对外选中值的收敛策略，默认 child（只收叶行）；parent = 最高整枝，all = 全部勾中的行。与 Tree 同义。 */
    checkedStrategy?: CascadeStrategy
    /**
     * 需要的前缀列，按给定顺序插在最前面，默认不插入任何列。
     *
     * 它们由库插入并占用列号：不占用时右侧所有列的 aria-colindex 会整体错位，
     * 这正是使用者手工向 columns 中添加假列的原因。作者按 `api.columns` 渲染即可，
     * 每一项都声明 `kind`。
     */
    prefixColumns?: TableColumnKind[]
    /**
     * 列偏好。提供即受控：内部不自行修改，写入只发 onColumnPreferenceChange。
     * 持久化归使用者：库只负责把它计算进生效列。
     */
    columnPreference?: TableColumnPreference
    defaultColumnPreference?: TableColumnPreference
    /**
     * 当前页码与每页条数。手写结构时只用于计算序号，不参与切片：切片归调用方（或分页组件的 `api.slice`），
     * 都未提供时序号回退为可见序。数据驱动模式开了 pagination 时表格按它们切片，pageSize 缺省 10；
     * 两个都是提供即受控，写入只发 onPageChange / onPageSizeChange。
     */
    page?: number
    pageSize?: number
    /** 数据驱动模式开了 pagination 时的非受控初始每页条数，默认 10。 */
    defaultPageSize?: number
    /**
     * 数据驱动模式开了 pagination 时表后分页里可选的每页条数档位，与分页组件的同名属性同义；
     * 给了才铺每页条数下拉，换档时页码按改档前的第一条换算，第一条仍留在页内。
     */
    pageSizeOptions?: number[]
    /** 数据加载中：root 报告 aria-busy；表体为空时加载态节点显示，已有行时表体原样保留、照常可操作。 */
    loading?: boolean
    /** 显式声明表体为空；未提供时按 rows 是否为空推导。 */
    empty?: boolean
    /** 表头吸顶：只写 data-fixed（布尔），固定的实现归皮肤。列冻结使用 data-frozen，两者不同名。 */
    stickyHeader?: boolean
    /** 斑马纹：表体偶数行换一层浅底。 */
    striped?: boolean
    /** 形态：outline 画外框与圆角（默认），ghost 去掉外框只留行间横线，subtle 淡底。默认 outline。 */
    variant?: ControlVariant
    /** 列与列之间加竖分隔线，写为 root 上的 data-split。 */
    split?: boolean
    /**
     * 表尾行数，缺省 0。行号空间的最后几行留给它们，aria-rowcount 也把它们计入；
     * 每一行表尾经 getFooterRowProps 写明第几行（level）。
     */
    footerRows?: number
    /** 表尾吸底：只写 data-fixed（布尔），钉在滚动容器下沿的实现归皮肤，与 stickyHeader 对称。 */
    stickyFooter?: boolean
    /** 上下键到达首尾是否回绕，默认 false。 */
    loop?: boolean
    /** 表体的键盘导航粒度，缺省 row（只落在行上）；cell 时格子也是焦点落点，见 TableNavigation。 */
    navigation?: TableNavigation
    /** 文字方向，默认 ltr；只对调左右方向键的展开 / 收起语义。 */
    dir?: Direction
    /** 密度：sm / md / lg。只影响单元格的纵向内边距与字号，列宽算法不受影响。 */
    size?: Size
    translations?: Partial<TableTranslations>
    /**
     * 行可以拖动换位。整行都是拖动源；另有一个不占 Tab 位的拖动把手，
     * 触屏路径只经它（见 getRowDragTriggerProps）。
     */
    rowReorderable?: boolean
    onRowMove?: (details: TableRowMoveDetails) => void
    /**
     * 本次移动是否允许。收到的是折算后的落点。
     * 未提供时全部允许：落进自身后代与落在禁用行上两条由库自行拦截。
     */
    allowRowDrop?: (move: TableRowMoveDetails) => boolean
    onColumnPreferenceChange?: (details: TableColumnPreferenceChangeDetails) => void
    onSortChange?: (details: TableSortChangeDetails) => void
    onFilterValueChange?: (details: TableFilterValueChangeDetails) => void
    onPageChange?: (details: TablePageChangeDetails) => void
    onPageSizeChange?: (details: TablePageSizeChangeDetails) => void
    onSelectionChange?: (details: TableSelectionChangeDetails) => void
    onExpandedValueChange?: (details: TableExpandedValueChangeDetails) => void
    /**
     * 行主操作：指针主键点在数据行上（column 是点中那一格的列 id），或焦点停在行上按 Enter（column 为 null）。
     * 点在行内的交互控件与表格自己的把手上、行拖动松手的那一次点击、禁用行、详情行、表头与脚注都不触发；
     * 选中、展开与 Space 的语义不变。
     */
    onAction?: (details: TableActionDetails) => void
  }
  context: {
    /** 排序链，有序且按 id 去重。受控（sort 提供）时 cell 直读 prop。 */
    sort: TableSortDescriptor[]
    /** 筛选值，按列 id 分开；勾选为空的列不留条目。受控（filterValue 提供）时 cell 直读 prop。 */
    filterValue: TableFilterValue
    /** 当前页码（未夹到有效范围的原值）。受控（page 提供）时 cell 直读 prop。 */
    page: number
    /** 数据驱动模式分页用的每页条数（未归一的原值）。受控（pageSize 提供）时 cell 直读 prop；手写结构的序号照旧读 prop。 */
    pageSize: number
    /** 指针停着、字又被裁掉的那一格（列开了 truncate），title 只写给它；没有时为 null。 */
    cellHint: TableCellHint | null
    /** 选中集合，可能是裸 'all'。单选时长度 ≤ 1。 */
    selection: TableSelection
    /** 展开集合，恒为数组。 */
    expandedValue: string[]
    /** 焦点位于表体时的瞬态锚点，焦点离开即清空。 */
    focusedRow: string | null
    /** 子行的进退场接上了：接上之前的首帧，表体带 data-instant，已有的行直接呈现。 */
    rowMotionTracked: boolean
    /** navigation 为 cell 时锚点所在的列；为 null 表示焦点在行上。随 focusedRow 一起清空。 */
    focusedColumn: string | null
    /**
     * 范围选的起点。与 focusedRow 是两个概念：那个跟随焦点、离场即清除，
     * 这个只在选中发生时移动，Shift 的范围从它计算。
     */
    selectionAnchor: string | null
    /**
     * 按住 Shift 之前的选中集。
     *
     * 每一次 Shift 都从它重新计算基线 ∪ 本段，而不是在上一次的结果上继续合并：
     * 只合并时连续按 Shift 只能把选区越拉越大，向回点击无法收回。
     * 任何非 Shift 的选中操作都会使它作废。
     */
    selectionBaseline: string[] | null
    /** 列偏好。受控（columnPreference 提供）时 cell 直读 prop。 */
    columnPreference: TableColumnPreference
    /** 正在拖动改宽的列；未拖动时为 null。 */
    resizingColumn: string | null
    /** 正在拖动换位的列；未拖动时为 null。 */
    draggingColumn: string | null
    /**
     * 正在拖动换位的行；未拖动时为 null。
     *
     * 按下不视为拖动：整行可拖动没有把手表明意图，需要移动够激活距离（笔与鼠标）
     * 或按满长按时长（触屏）才视为拖动，在此之前恒为 null。
     */
    draggingRow: string | null
    /** 行不可拖动的原因；可拖动时为 null。虚拟滚动那一条需要按下测量后才能确定。 */
    rowReorderBlocked: TableRowReorderReason | null
    /**
     * 当前的落点：松手即落在此处。指针不在任何可拖动列上时为 null，
     * 指示线随之消失：没有合法落点是一档真实状态，不应夹到最近的一端。
     */
    dropTarget: TableDropTarget | null
    /** 读屏播报文本。写入视觉隐藏的活动区域，不进入视觉版面。 */
    announcement: string
    /**
     * 按压通道：正被 Space / Enter 或触屏按住的那一个，按部件键记（见 TablePressedKey）；
     * 没有按住时为 null。抬起、失焦或指针取消即清空，加载中由机器自行松开。
     */
    pressed: TablePressedKey | null
    /** 挂载后实测的版面；没有需要实测的东西（冻结列都有数字宽度、没有纵向合并）时一直是空的。 */
    layout: TableLayout
    /** 横向滚动相对两端的位置；只在有冻结列时跟踪，值没变不写。 */
    scrollEdges: TableScrollEdges
  }
  computed: Record<string, never>
  refs: {
    /** 默认全部展开而数据还没到：等第一份非空的 rows，展开一次后置假。 */
    expandAllPending: boolean
    /** root 节点，实测版面从它往下量。适配器在挂载时填入。 */
    getRootEl: () => HTMLElement | null
    /** 开一个两帧的窗：窗里那一批行的增删播进退场。展开、收起动作在改展开集合之前调用；虚拟滚动时为 null。 */
    armRowMotion: (() => void) | null
    /** 正在拖动的列：按下时的列宽与指针横坐标。 */
    resize: { columnId: string, startWidth: number, originX: number } | null
    /**
     * 正在拖动换位的列：按下时测得的可拖动列矩形与指针横坐标。
     *
     * 矩形是一次性快照，全程不重新测量：重新测量会使让位之后再判落点自激振荡。
     */
    columnDrag: {
      columnId: string
      rects: DragRect[]
      originX: number
      pointerId: number
      /** 拖动源节点。拖动中用它测量版面整体移动的距离，见 snapshotDrift。 */
      source: HTMLElement | null
    } | null
    /**
     * 正在拖动换位的行。activated 之前只是按住，还不是拖动：
     * 整行可拖动没有把手表明意图，需要移动够激活距离才视为拖动。
     */
    rowDrag: {
      rowId: string
      rects: DragRect[]
      originY: number
      pointerId: number
      activated: boolean
      /** 拖动源节点。拖动中用它测量版面整体移动的距离，见 snapshotDrift。 */
      source: HTMLElement | null
    } | null
    /**
     * 行换位提交之后盯住宿主那一次重排的句柄：宿主按 ids 重排行时，行从旧位置滑到新位置。
     * 宿主没写回时留到下一次提交前或卸载时停掉。
     */
    reorder: (() => void) | null
    /** 行拖动刚松手：随后到来的那一次点击不算行主操作。下一次在行上按下时清掉。 */
    swallowClick: boolean
    /** 单元格级导航时替表体格内控件管 tabindex 的锁；挂载后由机器建好，卸载时还原。 */
    cellWidgets: CellWidgetLock | null
  }
  /**
   * 排序、选中、展开与列偏好都不编码进状态：它们是随时可读可写的事实，不是过程。
   * 改列宽与换列位是过程：有始有终、进行中要跟随指针、收尾要发一次通知，各有自己的状态。
   *
   * 键盘换位不进入拖动态：按一次即一次已过守卫的完整提交，没有进行中的阶段。
   */
  state: 'idle' | 'resizing' | 'columnDragging' | 'rowDragging'
  event:
    /** 整体改写排序链（外部 setSort 经过它）。 */
    | { type: 'SORT.SET', value: TableSortDescriptor[] }
    /** 点击一次排序把手：append 为真表示追加到链尾而不是替换整条链。 */
    | { type: 'SORT.TOGGLE', value: string, append: boolean }
    /** 改写一列的筛选值；value 为空即这一列不筛。回到第 1 页。 */
    | { type: 'FILTER.SET', column: string, value: string[] }
    /** 翻到某一页。 */
    | { type: 'PAGE.SET', value: number }
    /** 换每页条数；page 是换算好的新页码（改档前的第一条仍在页内），由连接层按此刻生效的页码算好带入。 */
    | { type: 'PAGE_SIZE.SET', value: number, page: number }
    /** 指针移进 / 移出开了 truncate 的一格：带全文的是真被裁掉了，null 撤掉。 */
    | { type: 'CELL.HINT', value: TableCellHint | null }
    /** 整体改写列偏好；value 缺席即清空，回到作者定义的原样。 */
    | { type: 'COLUMN_PREF.SET', value?: TableColumnPreference }
    /**
     * 按住改宽把手。宽度由连接层在按下时测量，状态机不涉及 DOM。
     * `snapshot` 是全部列当前的实际宽度：不把它们一起固定时，
     * 修改一列会使其余列重新分配剩余空间，表现为整排列宽错乱。
     */
    | { type: 'COLUMN_RESIZE.START', columnId: string, startWidth: number, originX: number, snapshot: Record<string, number> }
    | { type: 'COLUMN_RESIZE.MOVE', clientX: number }
    | { type: 'COLUMN_RESIZE.END' }
    | { type: 'COLUMN_RESIZE.CANCEL' }
    /** 键盘改宽：一次一步。 */
    | { type: 'COLUMN_RESIZE.STEP', columnId: string, delta: number }
    /** 按下拖拽把手：矩形快照与起点横坐标由连接层测量后传入。 */
    | { type: 'COLUMN_DRAG.START', columnId: string, rects: DragRect[], originX: number, pointerId: number, source: HTMLElement | null }
    | { type: 'COLUMN_DRAG.MOVE', clientX: number }
    | { type: 'COLUMN_DRAG.END' }
    | { type: 'COLUMN_DRAG.CANCEL' }
    /** 键盘换位：按一次即一次完整提交，不进入拖动态。 */
    | { type: 'COLUMN.MOVE_BY', columnId: string, target: DropTarget }
    /** 按在行上：矩形快照与起点纵坐标由连接层测量后传入。此时只是按住，不视为拖动。 */
    /**
     * 从专用的拖动把手开始：按下即拖动，不再等待激活距离。
     * 把手是不占 Tab 位的独立可触区域，意图无歧义，触屏路径也只经它。
     */
    | { type: 'ROW_DRAG.START', rowId: string, rects: DragRect[], originY: number, pointerId: number, activate?: boolean, source: HTMLElement | null }
    | { type: 'ROW_DRAG.MOVE', clientY: number }
    | { type: 'ROW_DRAG.END' }
    | { type: 'ROW_DRAG.CANCEL' }
    | { type: 'ROW.MOVE_BY', rowId: string, target: DropTarget }
    /**
     * 按下测量之后如实写回：不可拖动时附带原因，可拖动时写 null。
     *
     * 必须能写回 null：虚拟滚动那一条只有测量后才能确定，判定一次即锁定的话，
     * 宿主把整份渲染出来之后也无法恢复。
     */
    | { type: 'ROW.REORDER_BLOCKED', reason: TableRowReorderReason | null }
    /** 修改一列的显隐 / 位置 / 宽度 / 冻结。 */
    | { type: 'COLUMN_PREF.PATCH', columnId: string, hidden?: boolean, toIndex?: number, width?: number | string, sticky?: boolean | 'start' | 'end' }
    /** 整体改写选中集合。 */
    | { type: 'SELECTION.SET', value: TableSelection }
    /** 切换单行选中（单选替换、复选增删）。 */
    | { type: 'ROW.SELECT', value: string, extend?: boolean }
    /** 全选把手：已全选则清空，否则把当前可选行全部纳入。 */
    | { type: 'SELECTION.ALL_TOGGLE' }
    /** 整体改写展开集合。 */
    | { type: 'EXPANDED.SET', value: string[] }
    | { type: 'ROW.EXPAND', value: string }
    | { type: 'ROW.COLLAPSE', value: string }
    | { type: 'ROW.EXPAND_TOGGLE', value: string }
    | { type: 'ROW_MOTION.TRACKED' }
    /** 焦点落到行上。keepColumn 为真时保留锚点的列：换位提交后锚点跟着那一行走，格子上的焦点不回到行。 */
    | { type: 'ROW.FOCUS', value: string, keepColumn?: boolean }
    /** navigation 为 cell 时焦点落到格子或格内控件上。 */
    | { type: 'CELL.FOCUS', row: string, column: string }
    /** 焦点离开表体，或持有焦点的行被移出 DOM（此时浏览器不派发 focusout，由适配器上报）。 */
    | { type: 'TABLE.BLUR' }
    /**
     * 某个可按部件被 Space / Enter 或触屏按住。disabled 是该部件自身的禁用事实（行禁用、列不可排序、
     * 全选无基数等），由 connect 判定后随事件带入。
     */
    | { type: 'PRESS.START', key: TablePressedKey, disabled?: boolean }
    /** 按住的部件抬起、失焦或指针取消；只松开键对应的那一个。 */
    | { type: 'PRESS.END', key: TablePressedKey }
  tag: never
  guard: 'canPress'
  action:
    | 'setColumnPreference'
    | 'patchColumnPreference'
    | 'setSort'
    | 'toggleSort'
    | 'setFilter'
    | 'setPage'
    | 'setPageSize'
    | 'setCellHint'
    | 'clearCellHint'
    | 'setSelection'
    | 'selectRow'
    | 'toggleSelectAll'
    | 'setExpanded'
    | 'seedExpandAll'
    | 'expandRow'
    | 'collapseRow'
    | 'toggleExpandRow'
    | 'setFocusedRow'
    | 'setFocusedCell'
    | 'syncCellWidgets'
    | 'clearFocusedRow'
    | 'startColumnResize'
    | 'trackColumnResize'
    | 'stepColumnWidth'
    | 'endColumnResize'
    | 'cancelColumnResize'
    | 'startColumnDrag'
    | 'trackColumnDrag'
    | 'endColumnDrag'
    | 'cancelColumnDrag'
    | 'moveColumnBy'
    | 'startRowDrag'
    | 'trackRowDrag'
    | 'endRowDrag'
    | 'cancelRowDrag'
    | 'moveRowBy'
    | 'blockRowReorder'
    | 'startPress'
    | 'endPress'
    | 'releaseWhenInert'
    | 'markRowMotionTracked'
  effect: 'trackResizePointer' | 'trackColumnDragPointer' | 'trackRowDragPointer' | 'measureLayout' | 'trackScrollEdges' | 'lockCellWidgets' | 'trackRowMotion' | 'trackDetailDisclosure'
}

export interface TableApi<T extends PropTypes = PropTypes> {
  /**
   * 生效的列：前缀列在前、数据列在后，各自声明 kind。
   * 列号、渲染顺序都以它为准；不需要前缀列时它与作者提供的一致。
   */
  columns: readonly TableColumn[]
  /**
   * 可以拖动换位的列 id 段。声明了 `reorderable`、不是冻结列、且彼此相连。
   *
   * 冻结列与不可拖动的列是屏障，把可拖动范围切分为段；这里给出的是最长的一段。
   * 用它决定是否渲染把手，与库内部判定能否落下的口径是同一份。
   */
  draggableColumns: readonly string[]
  /**
   * 行不可拖动的原因，可拖动时为 null。声明了 rowReorderable 才可能非空。
   * 库不自行弹出提示：是否把原因显示给用户由使用者决定。
   */
  rowReorderDisabledReason: TableRowReorderReason | null
  /** 当前的落点；松手即落在此处。没有合法落点时为 null，指示线随之消失。 */
  dropTarget: TableDropTarget | null
  /** 读屏播报文本。渲染进 live-region，不进入视觉版面。 */
  announcement: string
  /** 作者提供的行定义。 */
  rows: readonly TableRowDef[]
  /** 展开展平后的可见行序列（详情行插在所属数据行之后）。 */
  visibleRows: readonly TableVisibleRow[]
  sort: TableSortDescriptor[]
  /** 给了 data，表格自己算排序、筛选与分页（远程模式下这三样归服务端）。 */
  dataDriven: boolean
  /** 数据驱动模式开了 remote：data 原样就是这一页，表格只改写状态、发事件。 */
  remote: boolean
  /** 数据驱动模式下当前页的记录，排过序、筛过，与表体的数据行一一对应；远程模式下就是 data；手写结构时为空数组。 */
  records: readonly TableRecord[]
  /**
   * 数据驱动模式下筛过之后的总条数，分页按它算页数：本地模式是表格自己筛出来的，远程模式是 recordCount（缺省 data 的条数）；
   * 手写结构时为可见数据行的条数。
   */
  recordCount: number
  /** 一行的记录（整份 data 里的，不止当前页）；手写结构时恒为 undefined。 */
  recordOf: (rowId: string) => TableRecord | undefined
  /** 某一行某一列格子里显示的文字：列的 format，没有就取字段值转字符串；手写结构时为空串。 */
  cellText: (rowId: string, columnId: string) => string
  filterValue: TableFilterValue
  /** 改写一列的筛选值，空数组即这一列不筛；随之回到第 1 页。 */
  setFilter: (columnId: string, values: string[]) => void
  /** 数据驱动模式开了 pagination：表格按页切片，表后铺分页。 */
  paginated: boolean
  /** 当前页码：开了分页时已夹到有效范围；否则为 page 的原值，缺省 1。 */
  page: number
  /** 每页条数：开了分页时缺省 10；否则为 pageSize 的原值，没给时为 0。 */
  pageSize: number
  /** 总页数：开了分页时按筛过的总条数算，至少 1；否则为 1。 */
  pageCount: number
  /** 表后分页里的每页条数档位，作者给了 pageSizeOptions 才有；没给时为 null，分页不铺每页条数下拉。 */
  pageSizeOptions: readonly number[] | null
  setPage: (page: number) => void
  /** 换每页条数：页码按改档前的第一条换算，第一条仍留在页内。 */
  setPageSize: (pageSize: number) => void
  /** 解析后的文案：排序钮、筛选钮的名字，空态与在途占位的字。 */
  translations: TableTranslations
  selection: TableSelection
  /** 全选把手的三态，只按可选行（未禁用）计算。 */
  selectionState: TableSelectionState
  selectionMode: TableSelectionMode
  expandedValue: string[]
  /** 焦点锚点；焦点不在表体中时为 null。 */
  focusedRow: string | null
  /** navigation 为 cell 时锚点所在的列，焦点在行上或不在表体中时为 null。 */
  focusedColumn: string | null
  /** 表体的键盘导航粒度。 */
  navigation: TableNavigation
  loading: boolean
  /** 表体为空（显式声明或 rows 为空）。 */
  empty: boolean
  /** aria-rowcount：表头行 + 可见行 + 表尾行。 */
  rowCount: number
  /** 表尾占几行，即 footerRows 取整后的值。 */
  footerRowCount: number
  /** aria-colcount：列定义的条数。 */
  columnCount: number
  /**
   * 表头按层排好的格子，每层一行；没有分组时只有一行、每格是一列。
   * 多级表头按它逐层渲染表头行与列头（带上 level），占位格也要渲。
   */
  headerRows: readonly (readonly TableHeaderCell[])[]
  /** 表头占几行，数据行的行号从它之后起算。 */
  headerRowCount: number
  /**
   * 某一格此刻的合并情形：起点给出跨度，被合并掉的给 covered。没有 cellSpan 时恒是 1×1、不被合并。
   * 作者据此省掉被合并格的内容，或在自绘时跳过它。
   */
  cellSpanOf: (rowId: string, columnId: string) => { rowSpan: number, colSpan: number, covered: boolean }
  isSelected: (value: string) => boolean
  isExpanded: (value: string) => boolean
  /** 该列当前的排序方向；不参与排序时为 null。 */
  sortDirection: (value: string) => TableSortDirection | null
  /** 该列在排序链里的优先级，1 起算；不参与排序时为 0。 */
  sortPriority: (value: string) => number
  setSort: (next: TableSortDescriptor[]) => void
  toggleSort: (value: string, options?: { append?: boolean }) => void
  setSelection: (next: TableSelection) => void
  /** 选中某一行。extend 为真时选中锚点到该行的范围（仅复选）。 */
  selectRow: (value: string, options?: { extend?: boolean }) => void
  toggleSelectAll: () => void
  setExpandedValue: (next: string[]) => void
  /** 展开全部可展开的行（有子行的与带详情的）；已展开的保持不动。 */
  expandAll: () => void
  /** 收起全部行。 */
  collapseAll: () => void
  expandRow: (value: string) => void
  collapseRow: (value: string) => void
  toggleExpandRow: (value: string) => void
  getRootProps: () => T['element']
  getCaptionProps: () => T['element']
  /**
   * 工具条：搜索、筛选、密度与列设置这些作用于整张表的控件放置在此。
   *
   * 它是 root 的兄弟不是子节点：root 是 grid 系角色，子节点只能是 row 与 rowgroup。
   * 不提供 role：一条控件带是否需要 role=toolbar（连同该套方向键 roving）由作者决定，
   * 需要时向其中放置一个 Toolbar 组件。
   */
  getToolbarProps: () => T['element']
  /**
   * 列设置区：一列一行，行中放显隐把手、列名与作者自行编写的宽度 / 冻结 / 排序控件。
   * 渲染内容按 `columnSettings`。
   */
  getColumnListProps: () => T['element']
  /** 一列的显隐把手（复选形态）。最后一列显示时它为 aria-disabled。 */
  getColumnVisibilityTriggerProps: (props: TableColumnProps) => T['element']
  getHeaderProps: () => T['element']
  getBodyProps: () => T['element']
  getFooterProps: () => T['element']
  /** 表头行：占行号空间最前面的几行；多级表头下写明第几行。 */
  getHeaderRowProps: (props?: TableHeaderRowProps) => T['element']
  /** 表尾行：占行号空间最后的几行；多行表尾下写明第几行。 */
  getFooterRowProps: (props?: TableFooterRowProps) => T['element']
  /**
   * 该行显示的序号。平表是分页全局序号，树形是大纲编号。
   * 不显示序号列时仍可调用：它是纯计算，不依赖是否有该列。
   */
  rowNumber: (rowId: string) => string
  /** 当前的列偏好。原样交出即可存储。 */
  columnPreference: TableColumnPreference
  /**
   * 列设置区按它渲染：作者定义的列，按偏好排序，隐藏的也在其中。
   * 每条自带显隐、冻结、宽度与排序，足以渲染一整行设置项而不必回头比对两份数组。
   */
  columnSettings: readonly TableColumnSetting[]
  /** 隐藏 / 显示一列。 */
  setColumnHidden: (columnId: string, hidden: boolean) => void
  /** 修改一列的冻结档。false 为不冻结，true 等于 'start'。 */
  setColumnSticky: (columnId: string, sticky: boolean | 'start' | 'end') => void
  /** 把一列移到某个位次（只在作者定义的列之间计算，0 起算）。 */
  moveColumn: (columnId: string, toIndex: number) => void
  /** 修改一列的宽度。 */
  setColumnWidth: (columnId: string, width: number | string) => void
  /** 整份偏好替换；未提供时清空，回到作者定义的原样。 */
  setColumnPreference: (next?: TableColumnPreference) => void
  getRowProps: (props: TableRowProps) => T['element']
  getColumnHeaderProps: (props: TableColumnProps) => T['element']
  /**
   * 列名。列头里唯一可收窄的一格：排序钮、列宽把手与列拖拽把手都是它的兄弟，
   * 列名太长时由它出省略号，把手不会被挤出列头。只投部件属性，不带状态。
   */
  getColumnLabelProps: () => T['element']
  getCellProps: (props: TableCellProps) => T['element']
  getSelectAllTriggerProps: () => T['element']
  getRowSelectTriggerProps: (props: TableRowProps) => T['element']
  /**
   * 排序钮。独立的定尺图标钮，排在列名之后；列名留在 column-header 上，
   * 钮的可及名取 translations.sort(列名)。只有 sortable 的列才渲染它。
   */
  getSortTriggerProps: (props: TableColumnProps) => T['element']
  /** 列宽把手。只有 resizable 的列才渲染它。 */
  getColumnResizeTriggerProps: (props: TableColumnProps) => T['element']
  /** 列拖拽把手。只有 reorderable 的列才渲染它。 */
  getColumnDragTriggerProps: (props: TableColumnProps) => T['element']
  /**
   * 行拖动把手。触屏路径唯一的入口，不占 Tab 位。
   *
   * 常驻即可：rowReorderable 关闭或该表不可拖动时它声明 data-disabled、也不再让出滚动，
   * 渲染不会出错。按是否可拖动决定是否渲染，会使 DOM 结构随状态变化。
   */
  getRowDragTriggerProps: (props: TableRowProps) => T['element']
  getExpandTriggerProps: (props: TableRowProps) => T['element']
  getExpandedRowProps: (props: TableRowProps) => T['element']
  getEmptyProps: () => T['element']
  getLoadingProps: () => T['element']
  /**
   * 取下一页的入口：是否还有下一页、点击后的行为都由作者决定，
   * 连接层只保证取数在途期间不可点击。
   */
  getLoadMoreTriggerProps: () => T['element']
  /**
   * 拖动过程的读屏播报区。视觉隐藏，文本取自 `announcement`。
   * 它必须在拖动开始之前就在 DOM 上：读屏不播报后插入的节点。
   */
  getLiveRegionProps: () => T['element']
}

/** 读屏文案，默认英文。列拖拽的播报文案从共用的一份并入。 */
export interface TableTranslations extends Partial<DragTranslations> {
  /**
   * 排序钮的名字。它是列头里独立的图标钮，不再包着列名：列名留在 `column-header` 上，
   * 钮自身只有一枚方向箭头，名字是它对读屏唯一的自述。
   */
  sort: (columnLabel: string) => string
  /** 列宽把手的名字。表头文字是列名，把手自身需要说明用途。 */
  columnResize: (columnLabel: string) => string
  /** 列拖拽把手的名字。同一个列头中有两个把手，两个都需要说明各自的身份。 */
  columnDrag: (columnLabel: string) => string
  /**
   * 列拖拽把手的角色说明（aria-roledescription），默认 draggable column。
   * 它与同一列头里的改宽把手（role=separator）都答方向键，读屏靠这一句分清哪个是换位。
   */
  columnDragRoleDescription: string
  /**
   * 全选把手的名字。它是默认为空的角色节点，行内的把手又是 aria-hidden 的，
   * 这里是整张表的选择功能对读屏唯一的入口，因此该文案总会发出。
   */
  selectAll: string
  /** 工具条的名字。它是 root 之外的一块区域，没有名字时只是页面上一组散落的按钮。 */
  toolbar: string
  /** 列设置区的名字。 */
  columnList: string
  /** 一列的显隐把手的名字。把手自身默认没有内容，名字是它对读屏唯一的自述。 */
  columnVisibility: (columnLabel: string) => string
  /** 数据驱动模式下列头筛选钮的名字。钮里只有皮肤画的漏斗，名字是它对读屏唯一的自述，菜单也跟着取这个名字。 */
  filter: (columnLabel: string) => string
  /** 标准结构里空态占位的字：表体为空且不在加载时露面。 */
  empty: string
  /** 标准结构里在途占位的字：表体为空且正在加载时露面，排在加载环之后。 */
  loading: string
}

/** 列拖拽的落点：落在哪一列的哪一侧。 */
export type TableDropTarget = DropTarget
