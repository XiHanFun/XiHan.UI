/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// @xihan-ui/designer-kit/field-inference —— 推断字段树：从一份 JSON 样例、从一份 JSON Schema 推断 DataField[]，
// 并把导入的字段并进现有字段。纯函数，不联网。

import type { JsonPath, JsonValue } from '@xihan-ui/core/json'
import type { FilterValueType } from '@xihan-ui/viz'
import type { DataField, DataFieldContent, DataFieldKind } from './data-fields'
import { formatJsonPath, isPlainObject } from '@xihan-ui/core/json'
import { isIsoText } from './iso-text'

/** 推断的选项。 */
export interface FieldInferenceOptions {
  /** 根是数组时，包住它的那个列表字段的名字，缺省 'items'。 */
  readonly rootName?: string
  /** 每个数组最多看几项，缺省 100；超出的不看，并记一条 sample-limit。 */
  readonly sampleLimit?: number
  /** 字段树最多几层，缺省 8；超出的对象不再展开，并记一条 depth-limit。 */
  readonly maxDepth?: number
  /** 识别 ISO 8601 的日期与日期时间文本，缺省 true。 */
  readonly detectDates?: boolean
  /** 把 data:image/… 与以图片扩展名结尾的 http(s) 地址标成 content: 'image'，缺省 false。 */
  readonly detectImages?: boolean
}

/**
 * 推断时值得告诉用户的情况：
 * - invalid-root：根是标量，或 Schema 的根不是 object / array；
 * - invalid-name：空键名，已跳过；
 * - mixed-type：同一路径见到几种标量类型（params.types），按文本；
 * - all-null：只见到 null，按文本；
 * - mixed-shape：同一路径既有对象又有标量或数组，取对象（没有对象时取数组）；
 * - empty-list：数组里没有可推断的项，列表没有子字段；
 * - scalar-list：标量数组，列表没有子字段，type 是元素类型；
 * - nested-list：数组的数组，只取外层，列表没有子字段；
 * - depth-limit：超出层数，这个对象不再展开；
 * - sample-limit：数组项超出上限（params.limit、params.count），后面的没看；
 * - unresolved-ref：外部或找不到的 $ref，按文本；
 * - circular-ref：循环引用，第二次出现时截断；
 * - union：oneOf / anyOf 合并了几支（params.count），全是对象时属性取并集、每一支都必填的才算必填，否则取第一支；
 * - dictionary：只有 additionalProperties / patternProperties 的对象，不展开；
 * - tuple：按位置给出元素的数组，取第一项。
 */
export type FieldInferenceNoteCode
  = | 'invalid-root'
    | 'invalid-name'
    | 'mixed-type'
    | 'all-null'
    | 'mixed-shape'
    | 'empty-list'
    | 'scalar-list'
    | 'nested-list'
    | 'depth-limit'
    | 'sample-limit'
    | 'unresolved-ref'
    | 'circular-ref'
    | 'union'
    | 'dictionary'
    | 'tuple'

/** 一条推断说明：文案由界面按 code 与 params 生成。 */
export interface FieldInferenceNote {
  readonly code: FieldInferenceNoteCode
  /** 字段名组成的路径，不含列表下标。 */
  readonly path: JsonPath
  readonly params?: Readonly<Record<string, JsonValue>>
}

/** DataField 放不下的信息，主要来自 JSON Schema。 */
export interface FieldAnnotation {
  readonly description?: string
  readonly required?: boolean
  readonly enum?: readonly JsonValue[]
  readonly default?: JsonValue
  /** 没有映射成字段类型的 format，如 email、uri。 */
  readonly format?: string
  readonly nullable?: boolean
}

/** 推断的结果。 */
export interface FieldInferenceResult {
  readonly fields: readonly DataField[]
  /** 按字段树的先后排列。 */
  readonly notes: readonly FieldInferenceNote[]
  /** 键是字段路径的 formatJsonPath 写法。 */
  readonly annotations: ReadonlyMap<string, FieldAnnotation>
}

/** mergeDataFields 里种类对不上的一处。 */
export interface DataFieldConflict {
  readonly path: JsonPath
  readonly current: DataField
  readonly incoming: DataField
}

/** mergeDataFields 的结果。 */
export interface DataFieldMergeResult {
  readonly fields: readonly DataField[]
  readonly conflicts: readonly DataFieldConflict[]
}

const DEFAULT_ROOT_NAME = 'items'
const DEFAULT_SAMPLE_LIMIT = 100
const DEFAULT_MAX_DEPTH = 8
const IMAGE_TEXT = /^(?:data:image\/|https?:\/\/\S+\.(?:png|jpe?g|gif|webp|svg|bmp|avif)(?:[?#]\S*)?$)/i
const ZONE_SUFFIX = /(?:z|[+-]\d{2}:?\d{2})$/i

type ScalarKind = 'string' | 'number' | 'boolean'

interface Collector {
  readonly notes: FieldInferenceNote[]
  readonly annotations: Map<string, FieldAnnotation>
}

/** 记一条推断提示：code 说明哪里不确定，path 指出位置；有参数才带 params */
function note(collector: Collector, code: FieldInferenceNoteCode, path: JsonPath, params?: Readonly<Record<string, JsonValue>>): void {
  collector.notes.push(params === undefined ? { code, path } : { code, path, params })
}

/** 给路径处的字段补注解，与已有的合并（同名项以新的为准） */
function annotate(collector: Collector, path: JsonPath, annotation: FieldAnnotation): void {
  // 没有可补的内容
  if (Object.keys(annotation).length === 0)
    return
  const key = formatJsonPath(path)
  collector.annotations.set(key, { ...collector.annotations.get(key), ...annotation })
}

/** 组装字段节点：可选项只在给了值时才写进去 */
function field(name: string, kind: DataFieldKind, extra: { readonly label?: string, readonly type?: FilterValueType, readonly content?: DataFieldContent, readonly children?: readonly DataField[] } = {}): DataField {
  return {
    name,
    ...(extra.label === undefined ? {} : { label: extra.label }),
    kind,
    ...(extra.type === undefined ? {} : { type: extra.type }),
    ...(extra.content === undefined ? {} : { content: extra.content }),
    ...(extra.children === undefined ? {} : { children: extra.children }),
  }
}

/** 把字段树连同收集到的提示与注解打包成结果 */
function result(fields: readonly DataField[], collector: Collector): FieldInferenceResult {
  return { fields, notes: collector.notes, annotations: collector.annotations }
}

// —— 从 JSON 样例推断 ——

/** 同一路径上见到的全部取值的汇总。 */
interface SampleShape {
  readonly scalars: Set<ScalarKind>
  /** 见到的字符串是否全都是日期、全都是日期或日期时间、至少一个日期时间、全都是图片地址。 */
  allDates: boolean
  allTemporal: boolean
  anyDateTime: boolean
  allImages: boolean
  sawNull: boolean
  /** 见到过对象：键按首次出现的顺序。 */
  object: Map<string, SampleShape> | undefined
  /** 见到过数组：元素的汇总。 */
  list: SampleShape | undefined
  /** 对象超出层数，没有展开。 */
  truncated: boolean
  /** 见到的最长数组的长度，超出上限时记下。 */
  overflow: number
}

/** 一个路径的空汇总：日期、日期时间、图片三个「全都是」从 true 起步，见到不符的文本再变 false */
function sampleShape(): SampleShape {
  return { scalars: new Set(), allDates: true, allTemporal: true, anyDateTime: false, allImages: true, sawNull: false, object: undefined, list: undefined, truncated: false, overflow: 0 }
}

interface SampleSettings {
  readonly sampleLimit: number
  readonly maxDepth: number
  readonly detectDates: boolean
  readonly detectImages: boolean
}

/** 把一段文本样例并进汇总：看它像不像日期、日期时间、图片地址。 */
function observeText(shape: SampleShape, text: string, settings: SampleSettings): void {
  // 开了日期探测：date 是纯日期，dateTime 是带时刻的（先去掉时区后缀再判）
  if (settings.detectDates) {
    const date = isIsoText('date', text)
    const dateTime = !date && isIsoText('datetime', text.replace(ZONE_SUFFIX, ''))
    shape.allDates &&= date
    shape.allTemporal &&= date || dateTime
    shape.anyDateTime ||= dateTime
  }
  // 开了图片探测：见到的文本全都像图片地址才算图片
  if (settings.detectImages)
    shape.allImages &&= IMAGE_TEXT.test(text)
}

/** 把一个取值并进它所在路径的汇总；depth 是这条路径的段数。 */
function observe(shape: SampleShape, value: JsonValue, depth: number, settings: SampleSettings): void {
  // null 只记下见过空值，不决定类型
  if (value === null) {
    shape.sawNull = true
  }
  else if (Array.isArray(value)) {
    // 数组：把元素并进同一份元素汇总
    shape.list ??= sampleShape()
    // 数组超过抽样上限：只看前面一部分，记下最长的长度供提示
    if (value.length > settings.sampleLimit)
      shape.overflow = Math.max(shape.overflow, value.length)
    // 只观察前 sampleLimit 项
    for (const item of value.slice(0, settings.sampleLimit))
      observe(shape.list, item, depth, settings)
  }
  // 对象：按键并进各自的子汇总
  else if (typeof value === 'object') {
    shape.object ??= new Map()
    // 再深一层就超过最大层数：标记截断，不再展开子键
    if (depth + 1 > settings.maxDepth) {
      shape.truncated = true
      return
    }
    // 逐键并进对应的子汇总，没见过的键先建一份空汇总
    for (const [key, child] of Object.entries(value)) {
      let childShape = shape.object.get(key)
      if (childShape === undefined) {
        childShape = sampleShape()
        shape.object.set(key, childShape)
      }
      observe(childShape, child, depth + 1, settings)
    }
  }
  // 其余是标量：记下类型，字符串再看文本特征
  else {
    const kind = typeof value as ScalarKind
    shape.scalars.add(kind)
    if (kind === 'string')
      observeText(shape, value as string, settings)
  }
}

/** 标量汇总的字段类型与内容；几种标量混在一起时按文本并记 mixed-type。 */
function scalarTypeOf(shape: SampleShape, path: JsonPath, settings: SampleSettings, collector: Collector): { readonly type: FilterValueType, readonly content?: DataFieldContent } {
  // 同一路径上混着多种标量类型：退回按文本
  if (shape.scalars.size > 1) {
    note(collector, 'mixed-type', path, { types: [...shape.scalars].sort() })
    return { type: 'string' }
  }
  const [kind] = shape.scalars
  // 不是字符串的标量（数字、布尔）：类型直接取
  if (kind !== 'string')
    return { type: kind! }
  const content: DataFieldContent | undefined = settings.detectImages && shape.allImages ? 'image' : undefined
  // 日期探测关闭按文本；全是纯日期为 date；全是日期或日期时间且至少有一个带时刻为 datetime；其余按文本
  const type: FilterValueType = !settings.detectDates ? 'string' : shape.allDates ? 'date' : shape.allTemporal && shape.anyDateTime ? 'datetime' : 'string'
  return content === undefined ? { type } : { type, content }
}

/** 把一层对象的汇总转成子字段列表 */
function sampleChildren(object: Map<string, SampleShape>, path: JsonPath, settings: SampleSettings, collector: Collector): DataField[] {
  const children: DataField[] = []
  // 按键首次出现的顺序处理
  for (const [name, shape] of object) {
    // 空名字的键做不成字段：记提示后跳过
    if (name === '') {
      note(collector, 'invalid-name', [...path, name])
      continue
    }
    children.push(sampleField(name, shape, [...path, name], settings, collector))
  }
  return children
}

/** 把一个路径的汇总转成字段：对象 → object，对象数组 → list，标量数组 → 带类型的 list，标量 → value，只见过 null → 文本 value。 */
function sampleField(name: string, shape: SampleShape, path: JsonPath, settings: SampleSettings, collector: Collector): DataField {
  const hasScalar = shape.scalars.size > 0
  // 既见过 null 又见过真实值：字段可空
  if (shape.sawNull && hasScalar)
    annotate(collector, path, { nullable: true })
  // 见过对象：当作 object
  if (shape.object !== undefined) {
    // 同时见过标量或数组：形状混用，只提示，仍按对象处理
    if (hasScalar || shape.list !== undefined)
      note(collector, 'mixed-shape', path)
    // 超过最大层数：只留一个空壳，不展开子字段
    if (shape.truncated) {
      note(collector, 'depth-limit', path)
      return field(name, 'object')
    }
    return field(name, 'object', { children: sampleChildren(shape.object, path, settings, collector) })
  }
  // 见过数组：当作 list，看元素是什么
  if (shape.list !== undefined) {
    // 同时见过标量：形状混用，只提示
    if (hasScalar)
      note(collector, 'mixed-shape', path)
    // 数组被截取过：提示抽样上限和实际的最大长度
    if (shape.overflow > 0)
      note(collector, 'sample-limit', path, { limit: settings.sampleLimit, count: shape.overflow })
    const element = shape.list
    // 元素是对象：list 带子字段
    if (element.object !== undefined) {
      if (element.scalars.size > 0 || element.list !== undefined)
        // 元素里同时混着标量或数组：形状混用，只提示
        note(collector, 'mixed-shape', path)
      // 元素对象超过最大层数：只留空壳
      if (element.truncated) {
        note(collector, 'depth-limit', path)
        return field(name, 'list')
      }
      return field(name, 'list', { children: sampleChildren(element.object, path, settings, collector) })
    }
    // 元素还是数组（嵌套数组）：不展开
    if (element.list !== undefined) {
      note(collector, 'nested-list', path)
      return field(name, 'list')
    }
    // 元素是标量：无子字段的 list，带标量类型
    if (element.scalars.size > 0) {
      note(collector, 'scalar-list', path)
      return field(name, 'list', scalarTypeOf(element, path, settings, collector))
    }
    // 数组从来没有元素，没有样例可推
    note(collector, 'empty-list', path)
    return field(name, 'list')
  }
  // 只见过标量：value 字段
  if (hasScalar)
    return field(name, 'value', scalarTypeOf(shape, path, settings, collector))
  // 只见过 null：按文本 value，标可空
  note(collector, 'all-null', path)
  annotate(collector, path, { nullable: true })
  return field(name, 'value', { type: 'string' })
}

/**
 * 从一份 JSON 样例推断字段树：对象 → object，对象数组 → list（子字段取各项键的并集），标量 → value 并带类型，
 * 标量数组 → 没有子字段的 list。根是对象时结果是它的键；根是数组时包成一个名为 rootName 的列表字段；根是标量时报 invalid-root。
 * 不推断显示名。传入的样例不会被改动。
 */
export function inferDataFields(sample: JsonValue, options: FieldInferenceOptions = {}): FieldInferenceResult {
  const collector: Collector = { notes: [], annotations: new Map() }
  const settings: SampleSettings = {
    sampleLimit: options.sampleLimit ?? DEFAULT_SAMPLE_LIMIT,
    maxDepth: options.maxDepth ?? DEFAULT_MAX_DEPTH,
    detectDates: options.detectDates ?? true,
    detectImages: options.detectImages ?? false,
  }
  const root = Array.isArray(sample) ? { [options.rootName ?? DEFAULT_ROOT_NAME]: sample } : sample
  // 根不是对象（数组已在上面包成对象）：没法推断
  if (!isPlainObject(root)) {
    note(collector, 'invalid-root', [])
    return result([], collector)
  }
  const shape = sampleShape()
  observe(shape, root as JsonValue, 0, settings)
  return result(sampleChildren(shape.object!, [], settings, collector), collector)
}

// —— 从 JSON Schema 推断 ——

type SchemaNode = Readonly<Record<string, unknown>>

interface SchemaContext {
  readonly root: SchemaNode
  readonly maxDepth: number
  readonly collector: Collector
}

/** JSON Pointer 的一段：先按 URI 片段解码，再还原 ~1 与 ~0；写法不合法时为 undefined。 */
function decodePointerToken(token: string): string | undefined {
  let text: string
  // 百分号编码不合法：这一段无法解码
  try {
    text = decodeURIComponent(token)
  }
  catch {
    return undefined
  }
  return text.replaceAll('~1', '/').replaceAll('~0', '~')
}

/** 本文档内的 JSON Pointer 引用（# 或 #/…）指向的节点；外部引用、找不到时为 undefined。 */
function resolvePointer(root: SchemaNode, ref: string): unknown {
  // # 指整份文档
  if (ref === '#')
    return root
  // 只认本文档内的引用（# 开头），外部地址不解析
  if (!ref.startsWith('#/'))
    return undefined
  let node: unknown = root
  // 逐段往下取
  for (const token of ref.slice(2).split('/')) {
    const key = decodePointerToken(token)
    // 这一段解码失败
    if (key === undefined)
      return undefined
    // 当前节点既不是对象也不是数组，没法再往下
    if (!isPlainObject(node) && !Array.isArray(node))
      return undefined
    // 当前节点没有这个键
    if (!Object.hasOwn(node as object, key))
      return undefined
    node = (node as Record<string, unknown>)[key]
  }
  return node
}

/** 一个节点展开引用、allOf 与只差 null 的 oneOf / anyOf 之后的样子。 */
interface ResolvedSchema {
  readonly node: SchemaNode
  readonly nullable: boolean
  /** 这条路径上已经展开过的引用，用来查循环。 */
  readonly refs: readonly string[]
  readonly failed?: 'unresolved-ref' | 'circular-ref'
}

/** 非对象的值一律当空节点处理 */
function asNode(value: unknown): SchemaNode {
  return isPlainObject(value) ? value as SchemaNode : {}
}

/** 去掉指定键之后的浅拷贝 */
function withoutKeys(node: SchemaNode, keys: readonly string[]): SchemaNode {
  return Object.fromEntries(Object.entries(node).filter(([key]) => !keys.includes(key)))
}

/**
 * 把 source 的 properties 与 required 并进 target：override 为 true 时同名属性以 source 为准，
 * 否则保留 target 已有的；required 取并集
 */
function mergeProperties(target: Record<string, unknown>, source: SchemaNode, override: boolean): void {
  const properties = asNode(source.properties)
  const merged = { ...asNode(target.properties) } as Record<string, unknown>
  for (const [key, value] of Object.entries(properties)) {
    if (override || !Object.hasOwn(merged, key))
      merged[key] = value
  }
  target.properties = merged
  if (Array.isArray(source.required))
    target.required = [...new Set([...requiredNames(target), ...requiredNames(source)])]
}

/** 节点上写的必填名单；没写或写得不对时为空 */
function requiredNames(node: SchemaNode): readonly unknown[] {
  return Array.isArray(node.required) ? node.required : []
}

/** 显式写了 object，或没写 type 但有 properties */
function isObjectSchema(node: SchemaNode): boolean {
  return node.type === 'object' || (node.type === undefined && isPlainObject(node.properties))
}

/** type 就是 null */
function isNullSchema(node: SchemaNode): boolean {
  return node.type === 'null'
}

/**
 * 把一个节点展开到没有 $ref / allOf / oneOf / anyOf 为止，返回展开后的节点、是否可空、走过的引用链；
 * 引用循环或找不到时带 failed。refs 是到这里为止已展开过的引用，用来发现循环。
 */
function resolveSchema(value: unknown, refs: readonly string[], context: SchemaContext, path: JsonPath): ResolvedSchema {
  let node = asNode(value)
  let nullable = false
  let chain = refs
  // 反复展开：每一轮处理一种组合写法，处理完 continue 重新判断，没有可展开的了就返回
  for (;;) {
    // 第一步：$ref——取到目标节点，与本节点的其余键合并（本节点的键优先）
    if (typeof node.$ref === 'string') {
      const ref = node.$ref
      // 这条引用在当前链上已经出现过：循环引用，放弃展开
      if (chain.includes(ref))
        return { node: {}, nullable, refs: chain, failed: 'circular-ref' }
      const target = resolvePointer(context.root, ref)
      // 引用目标找不到，或不是对象
      if (!isPlainObject(target))
        return { node: {}, nullable, refs: chain, failed: 'unresolved-ref' }
      chain = [...chain, ref]
      node = { ...target as SchemaNode, ...withoutKeys(node, ['$ref']) }
      continue
    }
    // 第二步：allOf——各部分逐个展开后合并：普通键先到先得，properties 后面的覆盖前面的，required 取并集
    if (Array.isArray(node.allOf)) {
      const merged: Record<string, unknown> = { ...withoutKeys(node, ['allOf']) }
      // 逐个展开各部分
      for (const part of node.allOf) {
        const resolved = resolveSchema(part, chain, context, path)
        nullable ||= resolved.nullable
        // 除 properties / required 外，本节点没有的键才从这一部分补进来
        for (const [key, item] of Object.entries(resolved.node)) {
          if (key === 'properties' || key === 'required')
            continue
          if (!Object.hasOwn(merged, key))
            merged[key] = item
        }
        mergeProperties(merged, resolved.node, true)
      }
      // 合并后一个属性也没有：去掉空的 properties
      if (Object.keys(asNode(merged.properties)).length === 0)
        delete merged.properties
      node = merged
      continue
    }
    const variants = Array.isArray(node.oneOf) ? node.oneOf : Array.isArray(node.anyOf) ? node.anyOf : undefined
    // 第三步：oneOf / anyOf——先展开各分支，去掉 null 分支（去掉过就标可空）
    if (variants !== undefined) {
      const resolved = variants.map(variant => resolveSchema(variant, chain, context, path))
      const kept = resolved.filter(variant => !isNullSchema(variant.node))
      nullable ||= kept.length < resolved.length || kept.some(variant => variant.nullable)
      const rest = withoutKeys(node, ['oneOf', 'anyOf'])
      // 分支全是 null：整个节点当作 null 类型
      if (kept.length === 0) {
        node = { ...rest, type: 'null' }
        continue
      }
      // 只剩一个分支：直接取它，等于没有联合
      if (kept.length === 1) {
        // 这个分支展开失败：把失败原样带出去
        if (kept[0]!.failed !== undefined)
          return { ...kept[0]!, nullable }
        node = { ...kept[0]!.node, ...rest }
        continue
      }
      // 还剩多个分支：记一条联合提示
      note(context.collector, 'union', path, { count: kept.length })
      // 全是对象分支：属性取并集（同名属性以先出现的分支为准）。节点自己就是对象时，没写 type 的分支（常见的是只写 required）
      // 约束的是这个对象，也算对象分支
      if (kept.every(variant => isObjectSchema(variant.node) || (isObjectSchema(rest) && variant.node.type === undefined))) {
        const merged: Record<string, unknown> = { ...rest, type: 'object' }
        for (const variant of kept)
          mergeProperties(merged, withoutKeys(variant.node, ['required']), false)
        // 数据只落在其中一支上：每一支都必填的才必填，再加上节点自己写的
        const shared = requiredNames(kept[0]!.node).filter(name => kept.every(variant => requiredNames(variant.node).includes(name)))
        merged.required = [...new Set([...requiredNames(rest), ...shared])]
        node = merged
      }
      else {
        // 分支类型不一致：只取第一个分支，展开失败则带出失败
        if (kept[0]!.failed !== undefined)
          return { ...kept[0]!, nullable }
        node = { ...kept[0]!.node, ...rest }
      }
      continue
    }
    return { node, nullable, refs: chain }
  }
}

/** 节点的类型：type 数组去掉 null，只剩一种时取它；没写 type 时按 properties、items、enum / const 推。 */
function schemaType(node: SchemaNode): { readonly type: string | undefined, readonly nullable: boolean, readonly mixed?: readonly string[] } {
  // type 直接写成字符串：就是它
  if (typeof node.type === 'string')
    return { type: node.type, nullable: false }
  // type 写成数组：去掉 null（有则标可空）；剩一种就取它，只剩 null 则是 null，剩多种无法确定（mixed 列出它们）
  if (Array.isArray(node.type)) {
    const types = (node.type as unknown[]).filter((item): item is string => typeof item === 'string' && item !== 'null')
    const nullable = types.length < node.type.length
    if (types.length === 1)
      return { type: types[0], nullable }
    return types.length === 0 ? { type: 'null', nullable } : { type: undefined, nullable, mixed: [...new Set(types)].sort() }
  }
  // 没写 type：有 properties、additionalProperties 或 patternProperties 就当 object
  if (isPlainObject(node.properties) || node.additionalProperties !== undefined || node.patternProperties !== undefined)
    return { type: 'object', nullable: false }
  // 有 items 或 prefixItems 就当 array
  if (node.items !== undefined || node.prefixItems !== undefined)
    return { type: 'array', nullable: false }
  const values = Array.isArray(node.enum) ? node.enum as unknown[] : Object.hasOwn(node, 'const') ? [node.const] : undefined
  // 靠 enum / const 的取值推断：取值只有一种类型就取它（null 值标可空），多种则无法确定
  if (values !== undefined) {
    const kinds = [...new Set(values.filter(item => item !== null).map(item => typeof item === 'number' ? 'number' : typeof item === 'boolean' ? 'boolean' : 'string'))]
    return kinds.length === 1 ? { type: kinds[0], nullable: values.includes(null) } : { type: undefined, nullable: values.includes(null), mixed: kinds.sort() }
  }
  return { type: undefined, nullable: false, mixed: [] }
}

/** 取出节点上要记进注解的信息：description、required、enum / const、default、format、可空；format 为 date / date-time 已体现在类型里，不再记 */
function schemaAnnotation(node: SchemaNode, nullable: boolean, required: boolean): FieldAnnotation {
  const values = Array.isArray(node.enum) ? node.enum as JsonValue[] : Object.hasOwn(node, 'const') ? [node.const as JsonValue] : undefined
  const format = typeof node.format === 'string' && node.format !== 'date' && node.format !== 'date-time' ? node.format : undefined
  return {
    ...(typeof node.description === 'string' ? { description: node.description } : {}),
    ...(required ? { required: true } : {}),
    ...(values === undefined ? {} : { enum: values }),
    ...(Object.hasOwn(node, 'default') ? { default: node.default as JsonValue } : {}),
    ...(format === undefined ? {} : { format }),
    ...(nullable ? { nullable: true } : {}),
  }
}

/** 标量节点的字段类型与内容。 */
function scalarOf(node: SchemaNode, type: string): { readonly type: FilterValueType, readonly content?: DataFieldContent } {
  // 整数与浮点都按 number
  if (type === 'integer' || type === 'number')
    return { type: 'number' }
  // 布尔
  if (type === 'boolean')
    // 其余按字符串：format 决定是日期还是日期时间；contentMediaType 是图片的再标上图片内容
    return { type: 'boolean' }
  const fieldType: FilterValueType = node.format === 'date' ? 'date' : node.format === 'date-time' ? 'datetime' : 'string'
  return typeof node.contentMediaType === 'string' && /^image\//i.test(node.contentMediaType) ? { type: fieldType, content: 'image' } : { type: fieldType }
}

/** 把 object 节点的 properties 按顺序转成子字段 */
function schemaChildren(node: SchemaNode, refs: readonly string[], path: JsonPath, context: SchemaContext): DataField[] {
  const required = new Set(requiredNames(node))
  const children: DataField[] = []
  // 按 properties 的书写顺序处理
  for (const [name, child] of Object.entries(asNode(node.properties))) {
    // 空名字的键做不成字段：记提示后跳过
    if (name === '') {
      note(context.collector, 'invalid-name', [...path, name])
      continue
    }
    children.push(schemaField(name, child, refs, [...path, name], required.has(name), context))
  }
  return children
}

/** 对象节点的字段：超出层数或只是字典时不展开。 */
function objectField(name: string, node: SchemaNode, refs: readonly string[], path: JsonPath, kind: 'object' | 'list', context: SchemaContext): DataField {
  const label = typeof node.title === 'string' && kind === 'object' ? node.title : undefined
  // 只有 additionalProperties / patternProperties 而没有固定属性：是字典，不展开
  if (!isPlainObject(node.properties) && (node.additionalProperties !== undefined || node.patternProperties !== undefined)) {
    note(context.collector, 'dictionary', path)
    return field(name, kind, { label })
  }
  // 再往下一层就超过最大层数：只留空壳
  if (path.length + 1 > context.maxDepth) {
    note(context.collector, 'depth-limit', path)
    return field(name, kind, { label })
  }
  return field(name, kind, { label, children: schemaChildren(node, refs, path, context) })
}

/** 把 array 节点转成 list 字段：看 items 是对象、标量还是数组，决定带子字段还是带标量类型 */
function listField(name: string, node: SchemaNode, refs: readonly string[], path: JsonPath, label: string | undefined, context: SchemaContext): DataField {
  let items: unknown = node.items
  // 元组写法（prefixItems 或数组形式的 items）：只取第一项，记提示
  if (Array.isArray(node.prefixItems) || Array.isArray(node.items)) {
    note(context.collector, 'tuple', path)
    items = Array.isArray(node.prefixItems) ? node.prefixItems[0] : (node.items as unknown[])[0]
  }
  // items 没写或写成 true：元素类型不明
  if (items === undefined || items === true) {
    note(context.collector, 'empty-list', path)
    return field(name, 'list', { label })
  }
  const element = resolveSchema(items, refs, context, path)
  // items 展开失败（循环或找不到引用）：记对应提示，不推断元素
  if (element.failed !== undefined) {
    note(context.collector, element.failed, path)
    return field(name, 'list', { label })
  }
  const { type, mixed } = schemaType(element.node)
  // 元素是对象：list 带子字段，显示名取 title
  if (type === 'object') {
    const list = objectField(name, element.node, element.refs, path, 'list', context)
    return label === undefined ? list : { ...list, label }
  }
  // 元素还是数组（嵌套）：不展开
  if (type === 'array') {
    note(context.collector, 'nested-list', path)
    return field(name, 'list', { label })
  }
  note(context.collector, 'scalar-list', path)
  // 元素类型混用，无法确定：按文本
  if (mixed !== undefined) {
    note(context.collector, 'mixed-type', path, { types: [...mixed] })
    return field(name, 'list', { label, type: 'string' })
  }
  return field(name, 'list', { label, ...scalarOf(element.node, type ?? 'string') })
}

/** 把一个属性节点转成字段：先展开，再按类型分流；注解（description、required 等）同时记下 */
function schemaField(name: string, value: unknown, refs: readonly string[], path: JsonPath, required: boolean, context: SchemaContext): DataField {
  const outer = asNode(value)
  const resolved = resolveSchema(value, refs, context, path)
  const node = resolved.node
  const label = typeof outer.title === 'string' ? outer.title : typeof node.title === 'string' ? node.title : undefined
  // 展开失败：记提示，字段按文本，注解仍取自没展开的原节点
  if (resolved.failed !== undefined) {
    note(context.collector, resolved.failed, path)
    annotate(context.collector, path, schemaAnnotation(outer, resolved.nullable, required))
    return field(name, 'value', { label, type: 'string' })
  }
  const { type, nullable, mixed } = schemaType(node)
  annotate(context.collector, path, schemaAnnotation(node, resolved.nullable || nullable || type === 'null', required))
  // object：显示名优先取 object 自己的 title，没有再用外层的
  if (type === 'object') {
    const object = objectField(name, node, resolved.refs, path, 'object', context)
    return label === undefined || object.label !== undefined ? object : { ...object, label }
  }
  // array：交给 listField
  if (type === 'array')
    return listField(name, node, resolved.refs, path, label, context)
  // 只有 null 类型：按文本并提示 all-null
  if (type === 'null') {
    note(context.collector, 'all-null', path)
    return field(name, 'value', { label, type: 'string' })
  }
  // 类型无法确定（多种类型混用）：按文本
  if (mixed !== undefined) {
    note(context.collector, 'mixed-type', path, { types: [...mixed] })
    return field(name, 'value', { label, type: 'string' })
  }
  return field(name, 'value', { label, ...scalarOf(node, type!) })
}

/**
 * 从一份 JSON Schema（draft 2020-12 / draft-07 的常用子集）推断字段树：properties → 子字段，array 的 items → 列表，
 * format date / date-time → 日期 / 日期时间，contentMediaType image/* → 图片内容，title → 显示名；
 * description、required、enum / const、default、其余 format 与可空进 annotations。
 * 只解析本文档内的 $ref（# 或 #/…），不联网。根是 object 时结果是它的 properties；根是 array 时包成一个名为 rootName 的列表字段。
 */
export function dataFieldsFromJsonSchema(schema: JsonValue, options: Pick<FieldInferenceOptions, 'rootName' | 'maxDepth'> = {}): FieldInferenceResult {
  const collector: Collector = { notes: [], annotations: new Map() }
  // 根必须是对象节点
  if (!isPlainObject(schema)) {
    note(collector, 'invalid-root', [])
    return result([], collector)
  }
  const context: SchemaContext = { root: schema as SchemaNode, maxDepth: options.maxDepth ?? DEFAULT_MAX_DEPTH, collector }
  const resolved = resolveSchema(schema, [], context, [])
  const { type } = resolved.failed === undefined ? schemaType(resolved.node) : { type: undefined }
  // 根是 object：结果就是它的 properties
  if (type === 'object')
    return result(schemaChildren(resolved.node, resolved.refs, [], context), collector)
  // 根是 array：包成一个名为 rootName 的 list 字段，路径以这个名字起头
  if (type === 'array') {
    const name = options.rootName ?? DEFAULT_ROOT_NAME
    return result([listField(name, resolved.node, resolved.refs, [name], undefined, context)], collector)
  }
  note(collector, 'invalid-root', [])
  return result([], collector)
}

// —— 合并 ——

/**
 * 合并两层字段：保持 current 的次序，incoming 里同名且种类相同的递归合并（label、type、content 以 current 为准，缺的从 incoming 补）；
 * 同名但种类不同的记入 conflicts 并保留 current；incoming 独有的追加在末尾。
 */
function mergeLevel(current: readonly DataField[], incoming: readonly DataField[], path: JsonPath, conflicts: DataFieldConflict[]): DataField[] {
  const byName = new Map(incoming.map(item => [item.name, item]))
  const merged = current.map((existing) => {
    const other = byName.get(existing.name)
    // incoming 里没有同名字段：原样保留
    if (other === undefined)
      return existing
    byName.delete(existing.name)
    // 同名但种类不同（如 value 对 object）：记一条冲突，保留现有的
    if (other.kind !== existing.kind) {
      conflicts.push({ path: [...path, existing.name], current: existing, incoming: other })
      return existing
    }
    // value 没有子字段；object / list 递归合并子字段
    const children = existing.kind === 'value' ? undefined : mergeLevel(existing.children ?? [], other.children ?? [], [...path, existing.name], conflicts)
    return field(existing.name, existing.kind, {
      label: existing.label ?? other.label,
      type: existing.type ?? other.type,
      content: existing.content ?? other.content,
      children: children === undefined || (children.length === 0 && existing.children === undefined && other.children === undefined) ? undefined : children,
    })
  })
  return [...merged, ...byName.values()]
}

/**
 * 把导入的字段并进现有字段：同级按 name 对齐，现有的显示名、类型与内容优先，缺的取导入的；
 * 导入里新出现的字段追加在同级末尾；种类不同的保留现有的，记进 conflicts。两边都不会被改动。
 */
export function mergeDataFields(current: readonly DataField[], incoming: readonly DataField[]): DataFieldMergeResult {
  const conflicts: DataFieldConflict[] = []
  const fields = mergeLevel(current, incoming, [], conflicts)
  return { fields, conflicts }
}
