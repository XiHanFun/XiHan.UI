/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params } from '@xihan-ui/core'
import type { FormErrors } from './form.errors'
import type { FormArrayMutation, FormPath, FormPathRecord } from './form.path'
import type { FormPressedKey, FormRule, FormRules, FormSchema, FormValidateOn, FormValidationErrorDetails, FormValidationTask, FormValues } from './form.types'
import { focusFirst, focusSafely, getTabbables, queryItems, setup } from '@xihan-ui/core'
import { trackPartPresence } from '../shared/dom/part-presence'
import { formFieldGroupQuery, formFieldName } from './form.anatomy'
import { firstFormErrorName, formErrorNames, mergeFormErrors, normalizeFormErrors, sameFormErrors } from './form.errors'
import { cloneFormPathRecord, deleteFormPathValue, formPathEntries, formPathKey, getFormPathValue, rebaseFormArrayPath, rebaseFormPathRecord, sameFormPathRecords, setFormPathValue } from './form.path'
import { formValidateMessages, runFormRules } from './form.rules'
import { formValidateWithSchema } from './form.standard-schema'

const { createMachine, guards } = setup<FormSchema>()
const { not } = guards

/** 校验时机缺省：只在提交时校验。 */
export const FORM_DEFAULT_VALIDATE_ON: FormValidateOn = 'submit'

/** 缺省值收口在一处，机器与连接层都读它。 */
export function formValidateOn(mode: FormValidateOn | undefined): FormValidateOn {
  return mode ?? FORM_DEFAULT_VALIDATE_ON
}

/** 写一个字段的值，返回新表；值没变就原样返回同一份引用。 */
export function setFormFieldValue(values: FormValues, name: FormPath, value: unknown): FormValues {
  return setFormPathValue(values, name, value)
}

/**
 * 两张值表逐键比。
 * 不能用 cell 默认的 Object.is：受控宿主每次重渲都可能交来一份内容相同的新表，引用恒不相等。
 */
export function sameFormValues(a: FormValues, b: FormValues | undefined): boolean {
  // 没有对照值：算不同
  if (!b)
    return false
  return sameFormPathRecords(a, b)
}

/**
 * 规则的来源仍是 prop；一旦 FieldArray 变更行号，副本才接管路径迁移。
 * 外部替换 rules 后立即丢掉旧副本，新的 prop 重新成为真源。
 */
function currentFormRules(params: Params<FormSchema>): FormRules | undefined {
  const source = params.prop('rules')
  // prop 换了新的 rules：丢掉迁移副本，重新以 prop 为真源
  if (params.refs.get('rulesSource') !== source) {
    params.refs.set('rulesSource', source)
    params.refs.set('rules', source)
  }
  return params.refs.get('rules')
}

/** 用同一条数组路径变换迁移所有仍在进行的校验任务。 */
function rebaseValidation(
  params: Params<FormSchema>,
  name: FormPath,
  mutation: FormArrayMutation,
  value: unknown[],
): void {
  const running = params.refs.get('validation')
  const next = new Map<string | null, FormValidationTask>()
  // 逐个在途任务：按行号变更改写字段与值快照，对应行被删的任务直接丢弃
  for (const task of running.values()) {
    const field = task.field == null ? null : rebaseFormArrayPath(task.field, name, mutation)
    // 被删整行的字段任务已经不再有语义；后到结果不能写回。
    if (field === null && task.field !== null)
      continue
    task.field = field
    task.key = field == null ? null : formPathKey(field)
    task.values = setFormPathValue(rebaseFormPathRecord(task.values, name, mutation), name, value)
    next.set(task.key, task)
  }
  running.clear()
  // 按迁移后的键重新登记
  for (const [key, task] of next)
    running.set(key, task)
  syncValidating(params)
}

/** 已验证错误的来源标记也必须跟着行号走，不能只迁移可见文案。 */
function rebaseValidatedErrors(
  params: Params<FormSchema>,
  errors: FormErrors,
  name: FormPath,
  mutation: FormArrayMutation,
): void {
  const before = params.refs.get('validatedErrors')
  // 没有来自校验的错误：无需迁移
  if (before.size === 0)
    return
  const next = new Set<string>()
  // 只迁移来自校验算出的那些错误标记
  for (const [path] of formPathEntries(errors)) {
    if (!before.has(formPathKey(path)))
      continue
    const mapped = rebaseFormArrayPath(path, name, mutation)
    // 对应的行被删了：这条标记随之丢弃
    if (mapped !== null)
      next.add(formPathKey(mapped))
  }
  params.refs.set('validatedErrors', next)
}

/**
 * 表单里全部字段名，文档序。
 *
 * 只在事件那一刻调用，此时两个适配器看到的是同一份活 DOM。渲染期不得调用：
 * 那里 Vue 读到的是上一帧、WC 读到的是本帧，两侧会分叉。
 */
export function formFieldOrder(root: HTMLElement | null): FormPath[] {
  const out: FormPath[] = []
  // 按文档序收集字段容器的名字
  for (const el of queryItems(root, formFieldGroupQuery)) {
    const name = formFieldName(el)
    // 同一个字段拆成好几块渲染时只算最靠前的那一处
    if (name != null && !out.some(path => formPathKey(path) === formPathKey(name)))
      out.push(name)
  }
  return out
}

/**
 * 把焦点送进某个字段。
 *
 * 落点是容器里第一个可聚焦控件；控件全禁用或作者没放控件时退回容器自身
 * （它带着 tabindex=-1）。返回是否找到了这个字段的容器。
 */
export function focusFormField(root: HTMLElement | null, name: FormPath): boolean {
  const key = formPathKey(name)
  const group = queryItems(root, formFieldGroupQuery).find(el => formFieldName(el) != null && formPathKey(formFieldName(el)!) === key)
  // 没有这个字段的容器（可能没渲染）
  if (!group)
    return false
  // 先试容器里第一个可聚焦控件，没有再聚焦容器自身
  if (!focusFirst(getTabbables(group)))
    focusSafely(group)
  return true
}

/**
 * 字段值按结构比：数组与普通对象逐项比，Date 比时刻，其余按 Object.is。
 * FieldArray 每次变更都换一份新数组，按引用比会把改回原样的字段误判成改过。
 */
export function sameFormFieldValue(a: unknown, b: unknown): boolean {
  // 同一个值
  if (Object.is(a, b))
    return true
  // 日期按时刻比
  if (a instanceof Date && b instanceof Date)
    return a.getTime() === b.getTime()
  // 数组逐项比，长度或类型不同就不同
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false
    return a.every((item, index) => sameFormFieldValue(item, b[index]))
  }
  const plain = (value: unknown): value is Record<string, unknown> =>
    value != null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
  // 走到这里只剩普通对象可比，其余类型视为不同
  if (!plain(a) || !plain(b))
    return false
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && sameFormFieldValue(a[key], b[key]))
}

/** 有字段的值与初值不同：两张表里出现过的路径逐条按结构比。 */
export function formValuesDirty(values: FormValues, defaults: FormValues | undefined): boolean {
  const seen = new Set<string>()
  // 两张表里出现过的路径各比一次
  for (const [name] of [...formPathEntries(values), ...formPathEntries(defaults)]) {
    const key = formPathKey(name)
    // 比过的路径跳过
    if (seen.has(key))
      continue
    seen.add(key)
    if (!sameFormFieldValue(getFormPathValue(values, name), getFormPathValue(defaults, name)))
      return true
  }
  return false
}

/** 规则里声明的依赖：依赖字段的键 → 依赖它的那些字段。 */
function formDependents(rules: FormRules | undefined): Map<string, FormPath[]> {
  const out = new Map<string, FormPath[]>()
  // 逐字段的规则（单条或数组）里声明了 deps 的，登记成「依赖字段 → 依赖它的字段」
  for (const [name, rule] of formPathEntries(rules)) {
    for (const one of (Array.isArray(rule) ? rule : [rule]) as FormRule[]) {
      for (const dep of one.deps ?? []) {
        const key = formPathKey(dep)
        const list = out.get(key) ?? []
        // 同一对只记一次
        if (!list.some(item => formPathKey(item) === formPathKey(name)))
          list.push(name)
        out.set(key, list)
      }
    }
  }
  return out
}

/** 一次校验的收尾钩子：写回之后、被作废（stale）或校验器出错，三者恰好发生一个。 */
interface FormValidationHooks {
  onApplied?: (errors: FormErrors) => void
  onStale?: () => void
  onFailed?: (cause: unknown) => void
}

/** 忙碌状态来自有效任务，单个字段完成不能覆盖其他字段的状态。 */
function syncValidating({ context, refs }: Params<FormSchema>): void {
  context.set('validating', [...refs.get('validation').values()].some(task => task.pending))
}

/** 作废所有在途校验，并清掉校验中状态与校验异常。 */
function discardValidation({ context, refs }: Params<FormSchema>): void {
  refs.get('validation').clear()
  context.set('validating', false)
  context.set('validationError', null)
}

/** 同字段只保留最新任务；任务持有值快照，删除后即使 Promise 完成也不能写回。 */
function beginValidation(params: Params<FormSchema>, values: FormValues, field: FormPath | null): { task: FormValidationTask, pending: () => void, complete: () => boolean } {
  const running = params.refs.get('validation')
  const task: FormValidationTask = {
    field: Array.isArray(field) ? [...field] : field,
    key: field == null ? null : formPathKey(field),
    values: cloneFormPathRecord(values),
    pending: false,
  }
  running.set(task.key, task)
  params.context.set('validationError', null)
  syncValidating(params)
  return {
    task,
    // 标记任务进入异步等待；已被更新的任务顶掉就不管
    pending: (): void => {
      // 同字段已有更新的任务：这个不再算在途
      if (running.get(task.key) !== task)
        return
      task.pending = true
      syncValidating(params)
    },
    // 任务落定：从在途登记里移除；返回结果是否仍有效（没被顶掉、且值快照与现值一致）
    complete: (): boolean => {
      // 同字段已有更新的任务：这个结果作废
      if (running.get(task.key) !== task)
        return false
      running.delete(task.key)
      syncValidating(params)
      return sameFormValues(task.values, params.context.get('values'))
    },
  }
}

/** 校验执行与结果落地分开：只捕获校验器异常，不把用户事件处理器抛错当成校验失败。 */
function executeValidation(
  params: Params<FormSchema>,
  values: FormValues,
  field: FormPath | null,
  validate: () => FormErrors | Promise<FormErrors>,
  apply: (errors: FormErrors, field: FormPath | null) => void,
  hooks: FormValidationHooks = {},
): void {
  const validation = beginValidation(params, values, field)
  const { task } = validation
  // 校验器抛错或异步拒绝：任务已过期只报过期；否则记下 validationError 并通知
  const fail = (cause: unknown): void => {
    // 任务已被顶掉或值已变：只报过期，不写异常
    if (!validation.complete()) {
      hooks.onStale?.()
      return
    }
    discardValidation(params)
    const details: FormValidationErrorDetails = { cause, values: cloneFormPathRecord(task.values), field: Array.isArray(task.field) ? [...task.field] : task.field }
    params.context.set('validationError', details)
    params.prop('onValidationError')?.(details)
    hooks.onFailed?.(cause)
  }
  let outcome: FormErrors | Promise<FormErrors>
  // 同步抛错立即按失败处理
  try {
    outcome = validate()
  }
  catch (cause) {
    fail(cause)
    return
  }
  // 校验有结果：过期就丢弃，否则交给 apply 落进错误表
  const settle = (errors: FormErrors): void => {
    // 任务已被顶掉或值已变：丢弃结果
    if (!validation.complete()) {
      hooks.onStale?.()
      return
    }
    apply(errors, task.field)
    hooks.onApplied?.(errors)
  }
  // 返回 Promise：标记在途，落定后再走 settle / fail；同步结果直接落地
  if (outcome instanceof Promise) {
    validation.pending()
    void outcome.then(settle, fail)
  }
  else {
    settle(outcome)
  }
}

/**
 * 跑一次校验（可能读取整表），但只把当前字段写回错误表。
 * 规则与 validate 都没给就没有东西可算：只回一个空结果，不碰错误表。
 */
function validateOneField(params: Params<FormSchema>, values: FormValues, name: FormPath, hooks: FormValidationHooks = {}): void {
  const validate = params.prop('validate')
  const rules = currentFormRules(params)
  const rule = getFormPathValue(rules, name)
  // 没有规则也没有 validate：无事可算，直接报空结果
  if (!validate && !rule) {
    hooks.onApplied?.({})
    return
  }
  // 把这个字段的校验结果写进错误表；字段已被迁移删除（null）就不写
  const settle = (all: FormErrors, field: FormPath | null): void => {
    if (field == null)
      return
    // 这一条的来源改记成「校验算出来的」：接下来再编辑这个字段不该把它抹掉
    const validated = params.refs.get('validatedErrors')
    const key = formPathKey(field)
    // 校验已在变更前的字段上启动；结果仍从原键取，再落到任务迁移后的当前键。
    const error = getFormPathValue(all, name)
    // 有错记为「校验算出来的」，没错就移除这条记录
    if (error)
      validated.add(key)
    else
      validated.delete(key)
    params.context.set('errors', mergeFormErrors(params.context.get('errors'), setFormPathValue({}, field, error)))
  }
  executeValidation(
    params,
    values,
    name,
    () => runFormRules(
      rule ? setFormPathValue({}, name, rule) : undefined,
      validate,
      values,
      formValidateMessages(params.prop('validateMessages'), params.prop('translations')),
    ),
    settle,
    hooks,
  )
}

/** 逐字段结果并成一份：只留这几个字段各自算出来的那一条。 */
function fieldResultErrors(all: FormErrors, name: FormPath): FormErrors {
  const message = getFormPathValue(all, name)
  return message ? setFormPathValue({}, name, message) : {}
}

// 值表与错误表住在 context 的 cell 里（给定 prop 即受控：读直取 prop、写只发回调不落内部值）。
// 状态只编码"上一次提交有没有被拦下"，它不受控、也没有对应的 prop。
/** 字段组的行变更写出来的那几份值表：按值表的身份记，落值的 onChange 取出来附上。 */
const pendingArrayMutations = new WeakMap<FormValues, { name: FormPath, mutation: FormArrayMutation }>()

export const formMachine = createMachine({
  name: 'form',
  // 给了 schema 就把它与作者的 validate 并成一个 validate：提交、逐字段与 validateAll 几条路都走 validate，不必另接
  props: ({ props }) => (props.schema ? { ...props, validate: formValidateWithSchema(props.schema, props.validate) } : props),
  refs: ({ prop }) => ({
    getRootEl: () => null,
    validation: new Map(),
    // 空表起步：作者预置的 defaultErrors 不是校验算出来的，编辑那个字段就该让它走
    validatedErrors: new Set<string>(),
    rules: prop('rules'),
    rulesSource: prop('rules'),
    submitSequence: { n: 0 },
  }),
  context: ({ prop, cell }) => ({
    values: cell<FormValues>(() => ({
      value: prop('values'),
      defaultValue: cloneFormPathRecord(prop('defaultValues')),
      isEqual: sameFormValues,
      onChange: (values) => {
        const arrayMutation = pendingArrayMutations.get(values)
        prop('onValuesChange')?.(arrayMutation ? { values, arrayMutation } : { values })
      },
    })),
    errors: cell<FormErrors>(() => ({
      // 受控的错误表也要过清理：空串是"这条没错"，原样收下会让它一直算作有错
      value: prop('errors') === undefined ? undefined : normalizeFormErrors(prop('errors')),
      defaultValue: normalizeFormErrors(prop('defaultErrors')),
      isEqual: sameFormErrors,
      onChange: errors => prop('onErrorsChange')?.({ errors }),
    })),
    validating: cell<boolean>(() => ({ defaultValue: false })),
    validationError: cell<FormValidationErrorDetails | null>(() => ({ defaultValue: null })),
    // 按压通道：被 Space / Enter 或触屏按住的那一个部件（提交钮 / 重置钮 / 摘要条目），按 key 记
    pressed: cell<FormPressedKey | null>(() => ({ defaultValue: null })),
    summaryRendered: cell<boolean>(() => ({ defaultValue: false })),
    summaryErrors: cell<FormErrors>(() => ({ defaultValue: {} })),
    touched: cell<FormPathRecord<true>>(() => ({ defaultValue: {}, isEqual: sameFormPathRecords })),
    submitting: cell<boolean>(() => ({ defaultValue: false })),
  }),
  // 挂载即 idle：作者预置的 defaultErrors 不该让错误摘要一上来就显形
  initialState: () => 'idle',
  exit: ['discardValidation'],
  effects: ['trackSummaryPresence'],
  // 值变了（含宿主换 values）：作废值快照已不符的校验；rules 换了：同步副本；禁用 / 只读 / 在途 / 错误变化：松开按压
  watch: ({ track, prop, context, action }) => {
    track([context.dep('values'), () => prop('values')], () => action(['discardStaleValidation']))
    track([() => prop('rules')], () => action(['syncRules']))
    // 按住途中转入禁用 / 只读、异步校验开跑（提交在途，锁定重复操作），或按住的摘要条目所指字段改好了
    // （条目随之藏起）：不会再来 keyup，按压面由机器自己收
    track([() => prop('disabled'), () => prop('readOnly'), context.dep('validating'), context.dep('submitting'), context.dep('errors')], () => action(['releaseWhenInert']))
  },
  on: {
    'FIELD.SET': [
      // 禁用/只读整条吃掉，连 onValuesChange 都不发：受控宿主收到意图会照写，等于绕过禁用
      { guard: not('isEditable') },
      { actions: ['setFieldValue', 'clearExternalFieldError', 'validateChangedField', 'validateDependents'] },
    ],
    // 重置单个字段；禁用或只读时整条吃掉
    'FIELD.RESET': [
      { guard: not('isEditable') },
      { actions: ['resetField'] },
    ],
    // 不提交的校验：读值写错，与 disabled / readOnly 无关，与错误表的命令式口子同理
    'VALIDATE': { actions: ['runRequestedValidation'] },
    'SUBMIT.SETTLED': { actions: ['settleSubmit'] },
    // FieldArray 的有效 disabled/readOnly 已由统一 FormControlState 优先级解析并在自己的机器守住；
    // 这里仅接收结构化路径迁移，不能再次用 Form 根状态覆盖实例或最近 Field 的显式 false。
    'FIELD.ARRAY.MUTATE': { actions: ['mutateFieldArray'] },
    // 失焦：禁用时不处理，否则标记触碰并按 blur 时机校验
    'FIELD.BLUR': [
      { guard: not('isEnabled') },
      { actions: ['markTouched', 'validateBlurredField'] },
    ],
    // 错误表是命令式口子，与 disabled/readOnly 无关：服务端返回的错误也要能挂到只读表单上
    'ERROR.SET': { actions: ['setFieldError'] },
    'ERRORS.CLEAR': { actions: ['clearErrors'] },
    'ERROR.FOCUS': { actions: ['focusField'] },
    // 按压通道：两颗钮是原生 disabled、条目按错误表显隐，程序化派发由守卫再守一次；异步校验在途时不进
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    'SUMMARY.SNAPSHOT': { actions: ['snapshotSummary'] },
    'SUMMARY.RENDERED': { actions: ['setSummaryRendered'] },
  },
  states: {
    // 空闲（含提交成功后）：SUBMIT 依次判断，禁用不处理、提交在途不再提交，否则跑校验，由校验结果驱动转移
    idle: {
      on: {
        'SUBMIT': [
          { guard: not('isEnabled') },
          // 上一轮提交回调还没落定：再提交不发生，防重复提交
          { guard: 'isSubmitting' },
          // 这里只跑校验，由它送出 PASS / FAIL 再转移。
          // 把跑校验写进守卫的话，同一次提交会把 validate 跑两遍
          { actions: ['runValidation'] },
        ],
        'VALIDATION.FAIL': { guard: 'isValidationSnapshotCurrent', target: 'invalid', actions: ['invokeInvalid', 'focusFirstError'] },
        'VALIDATION.PASS': { guard: 'isValidationSnapshotCurrent', actions: ['invokeSubmit'] },
        // 重置：禁用或只读时吃掉，否则回到初值
        'RESET': [
          { guard: not('isEditable') },
          { actions: ['resetForm'] },
        ],
      },
    },
    // 上一次提交校验失败：错误摘要露面；错误改完后仍停在这里，直到下次提交通过或重置才回 idle
    invalid: {
      on: {
        // 再次提交：同 idle，重新校验
        'SUBMIT': [
          { guard: not('isEnabled') },
          { guard: 'isSubmitting' },
          { actions: ['runValidation'] },
        ],
        // 又没过：状态不变，但错误重报一次、焦点也重新送回第一个错处
        'VALIDATION.FAIL': { guard: 'isValidationSnapshotCurrent', actions: ['invokeInvalid', 'focusFirstError'] },
        'VALIDATION.PASS': { guard: 'isValidationSnapshotCurrent', target: 'idle', actions: ['invokeSubmit'] },
        // 重置：回到初值并回 idle
        'RESET': [
          { guard: not('isEditable') },
          { target: 'idle', actions: ['resetForm'] },
        ],
      },
    },
  },
  implementations: {
    guards: {
      isEnabled: ({ prop }) => !prop('disabled'),
      isSubmitting: ({ context }) => context.get('submitting'),
      isEditable: ({ prop }) => !prop('disabled') && !prop('readOnly'),
      /**
       * 按压守卫：整体禁用一律不进；异步校验在途（提交或逐字段）时锁定重复操作，也不进；
       * 重置钮只读按不动、摘要条目所指字段没有错误这类逐个部件的「按不动」由 connect 随事件带来。
       */
      canPress: ({ prop, context, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !e.disabled && !prop('disabled') && !context.get('validating') && !context.get('submitting')
      },
      isValidationSnapshotCurrent: ({ context, event }) => {
        const e = event.current()
        return (e.type === 'VALIDATION.PASS' || e.type === 'VALIDATION.FAIL') && sameFormValues(e.values, context.get('values'))
      },
    },
    effects: {
      /**
       * 错误摘要的进退场：提交失败且还有错时露面；错误全改完或重置时先播完退场，根上才写 hidden 收起。
       * 露面期间每一版错误表都记下来，退场那几帧照最后一版画，条目不会先于摘要一起消失。
       */
      trackSummaryPresence: ({ state, context, scope, send, track, flush }) => {
        const open = (): boolean => state.matches('invalid') && formErrorNames(context.get('errors')).length > 0
        track([open, context.dep('errors')], () => {
          // 摘要露面期间每一版错误表都记下来，退场时照最后一版画
          if (open())
            send({ type: 'SUMMARY.SNAPSHOT' })
        })
        // 挂载时就已露面也要先记一份
        if (open())
          send({ type: 'SUMMARY.SNAPSHOT' })
        return trackPartPresence({
          scope,
          id: scope.partId('form', 'error-summary'),
          open,
          track,
          flush,
          onRenderedChange: rendered => send({ type: 'SUMMARY.RENDERED', rendered }),
        })
      },
    },
    actions: {
      // 记下正被按住的部件
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.key)
      },
      // 只收自己那一下：另一个部件的 keyup 不该把正按着的这个松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.END' && context.get('pressed') === e.key)
          context.set('pressed', null)
      },
      // 转入禁用、异步校验开跑一律松开；只读松开重置钮；摘要条目所指字段改好了（条目藏起）也松开
      releaseWhenInert: ({ context, prop }) => {
        const pressed = context.get('pressed')
        // 没有按住任何部件
        if (pressed == null)
          return
        // 禁用、校验或提交在途、重置钮遇只读：松开
        if (prop('disabled') || context.get('validating') || context.get('submitting') || (pressed === 'reset' && prop('readOnly'))) {
          context.set('pressed', null)
          return
        }
        // 摘要条目所指字段已没有错误（条目藏起）：松开
        if (pressed.startsWith('error:') && !formErrorNames(context.get('errors')).some(name => `error:${formPathKey(name)}` === pressed))
          context.set('pressed', null)
      },
      // 空表不记：错误全改完那一刻摘要开始退场，要画的正是清空之前那一版
      snapshotSummary: ({ context }) => {
        const errors = context.get('errors')
        if (formErrorNames(errors).length > 0)
          context.set('summaryErrors', errors)
      },
      // 记下摘要是否已渲出来，退场时据此判断要不要播
      setSummaryRendered: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'SUMMARY.RENDERED')
          context.set('summaryRendered', e.rendered)
      },

      discardValidation,
      syncRules: (params) => {
        void currentFormRules(params)
      },
      // 值变了：丢掉值快照与现值不符的在途校验与校验异常，并重算校验中状态
      discardStaleValidation: (params) => {
        const running = params.refs.get('validation')
        const values = params.context.get('values')
        // 逐个在途任务：值快照与现值不一样就作废
        for (const [key, task] of running) {
          if (!sameFormValues(task.values, values))
            running.delete(key)
        }
        const error = params.context.get('validationError')
        if (error && !sameFormValues(error.values, values))
          params.context.set('validationError', null)
        syncValidating(params)
      },
      // FieldArray 增删换移行：值、错误、规则、触碰标记、在途校验与已验证标记一起按行号迁移，再整体写回
      mutateFieldArray: (params) => {
        const e = params.event.current()
        if (e.type !== 'FIELD.ARRAY.MUTATE')
          return
        const { context, refs } = params
        const beforeValues = context.get('values')
        const beforeErrors = context.get('errors')
        const nextValues = setFormPathValue(rebaseFormPathRecord(beforeValues, e.name, e.mutation), e.name, e.value)
        const nextErrors = rebaseFormPathRecord(beforeErrors, e.name, e.mutation)

        // 规则不是可变 prop：迁移自己的副本，下一次业务替换 rules 才切回新的来源。
        const rules = currentFormRules(params)
        if (rules)
          refs.set('rules', rebaseFormPathRecord(rules, e.name, e.mutation))

        rebaseValidatedErrors(params, beforeErrors, e.name, e.mutation)
        rebaseValidation(params, e.name, e.mutation, e.value)
        // 触碰标记跟着行号走：删掉的那一行一并忘掉
        context.set('touched', rebaseFormPathRecord(context.get('touched'), e.name, e.mutation))

        const previousError = context.get('validationError')
        // 在途的校验异常也跟着迁；对应行被删就清掉
        if (previousError) {
          const field = previousError.field == null ? null : rebaseFormArrayPath(previousError.field, e.name, e.mutation)
          context.set('validationError', field === null && previousError.field !== null
            ? null
            : { ...previousError, field, values: setFormPathValue(rebaseFormPathRecord(previousError.values, e.name, e.mutation), e.name, e.value) })
        }
        pendingArrayMutations.set(nextValues, { name: e.name, mutation: e.mutation })
        context.set('values', nextValues)
        context.set('errors', nextErrors)
      },
      // 写入字段值；值真的变了才作废在途校验
      setFieldValue: (params) => {
        const { context, event } = params
        const e = event.current()
        if (e.type !== 'FIELD.SET')
          return
        const current = context.get('values')
        const next = setFormFieldValue(current, e.name, e.value)
        if (next !== current)
          discardValidation(params)
        context.set('values', next)
      },

      /**
       * 编辑一个字段就清掉它身上那条来自库外的错误。
       *
       * 服务端返回的错误是经 setFieldError 写进来的，本库的校验不认识它：validateOn
       * 是 submit 时两次提交之间没有任何一条路径会重算它，而 validate 与 rules 都没给
       * 的表单连提交那一路的整表替换也不发生——用户照着提示改完，错误还挂在原处。
       * 校验自己算出来的那几条不动，它们由下一次校验负责收回。
       */
      clearExternalFieldError: ({ context, event, refs }) => {
        const e = event.current()
        if (e.type !== 'FIELD.SET' || refs.get('validatedErrors').has(formPathKey(e.name)))
          return
        context.set('errors', mergeFormErrors(context.get('errors'), setFormPathValue({}, e.name, undefined)))
      },

      // 仅在 validateOn 为 change 时才会真的校验
      validateChangedField: (params) => {
        const e = params.event.current()
        if (e.type !== 'FIELD.SET' || formValidateOn(params.prop('validateOn')) !== 'change')
          return
        // 按事件重算一份"写完之后"的值表，不回头读 context：
        // 值受控时上一条动作只发了回调、没落值，此刻 context 里还是宿主的旧表
        const next = setFormFieldValue(params.context.get('values'), e.name, e.value)
        validateOneField(params, next, e.name)
      },

      // 仅在 validateOn 为 blur 时才会真的校验
      validateBlurredField: (params) => {
        const e = params.event.current()
        if (e.type !== 'FIELD.BLUR' || formValidateOn(params.prop('validateOn')) !== 'blur')
          return
        validateOneField(params, params.context.get('values'), e.name)
      },

      /**
       * 提交这一路：整表跑（声明式规则 + validate 函数）、整表替换，与 validateOn 无关。
       * 两边都没给就沿用当下的错误表，作者可能自己在管错误（如服务端返回的）。
       * 整表提交取代先前的校验任务；变值、重置或卸载撤销旧快照，不自动重提。
       */
      runValidation: (params) => {
        const { prop, context, refs, send } = params
        const values = context.get('values')
        const validate = prop('validate')
        const rules = currentFormRules(params)
        discardValidation(params)
        // computed=true 是真跑过一轮：整表被替换掉，这张表整个记成校验算出来的，
        // 库外写进来的那几条随旧表一起作废。什么都没跑的那一路照旧不动来源登记。
        const computed = !!(validate || rules)
        // 结果落进错误表，再按有没有错送出 FAIL / PASS 驱动状态转移；真跑过校验时把错误来源整体重记
        const settle = (errors: FormErrors): void => {
          if (computed) {
            const validated = refs.get('validatedErrors')
            validated.clear()
            // 逐条记下这批错误都是校验算出来的
            for (const name of formErrorNames(errors))
              validated.add(formPathKey(name))
          }
          context.set('errors', errors)
          send(formErrorNames(errors).length > 0
            ? { type: 'VALIDATION.FAIL', errors, values }
            : { type: 'VALIDATION.PASS', errors, values })
        }
        executeValidation(
          params,
          values,
          null,
          () => computed ? runFormRules(rules, validate, values, formValidateMessages(prop('validateMessages'), prop('translations'))) : context.get('errors'),
          settle,
        )
      },

      /**
       * 校验通过即提交。回调返回 thenable 就进入提交在途：submitting 为真直到它落定，
       * 落定经 SUBMIT.SETTLED 回到机器，token 对不上最新一轮的不认。同步抛出照常向上抛。
       */
      invokeSubmit: ({ prop, event, context, refs, send }) => {
        const e = event.current()
        if (e.type !== 'VALIDATION.PASS')
          return
        const outcome = prop('onSubmit')?.({ values: e.values })
        // 回调没返回 thenable：同步提交，没有在途态
        if (outcome == null || typeof (outcome as PromiseLike<unknown>).then !== 'function')
          return
        const token = ++refs.get('submitSequence').n
        const values = e.values
        context.set('submitting', true)
        ;(outcome as PromiseLike<unknown>).then(
          () => send({ type: 'SUBMIT.SETTLED', token }),
          (cause: unknown) => send({ type: 'SUBMIT.SETTLED', token, error: { cause, values } }),
        )
      },

      // 提交回调落定：只认最新一轮，失败时通知 onSubmitError
      settleSubmit: ({ event, context, refs, prop }) => {
        const e = event.current()
        // 不是最新一轮提交的落定：忽略
        if (e.type !== 'SUBMIT.SETTLED' || e.token !== refs.get('submitSequence').n)
          return
        context.set('submitting', false)
        // 回调是被拒绝的
        if (e.error)
          prop('onSubmitError')?.({ cause: e.error.cause, values: e.error.values })
      },

      // 失焦时标记该字段已触碰
      markTouched: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'FIELD.BLUR')
          context.set('touched', setFormPathValue(context.get('touched'), e.name, true as const))
      },

      /**
       * 规则里声明了依赖的字段：依赖字段改了值，它在被触碰过（校验时机不是 submit）或正挂着错误时重新校验。
       * 值按事件重算一份，不回头读 context：值受控时上一条动作只发了回调、没落值。
       */
      validateDependents: (params) => {
        const e = params.event.current()
        if (e.type !== 'FIELD.SET')
          return
        const dependents = formDependents(currentFormRules(params)).get(formPathKey(e.name))
        // 没有字段依赖它
        if (!dependents?.length)
          return
        const next = setFormFieldValue(params.context.get('values'), e.name, e.value)
        const mode = formValidateOn(params.prop('validateOn'))
        // 逐个依赖它的字段：被触碰过（非 submit 时机）或正挂着错误才重新校验，自己不重复校验
        for (const dependent of dependents) {
          if (formPathKey(dependent) === formPathKey(e.name))
            continue
          const touched = getFormPathValue(params.context.get('touched'), dependent) === true
          const failing = getFormPathValue(params.context.get('errors'), dependent) !== undefined
          if ((mode !== 'submit' && touched) || failing)
            validateOneField(params, next, dependent)
        }
      },

      /**
       * 不提交的校验。整表：跑规则与 validate、整表替换错误表，不转移状态（错误摘要不露面）、不搬焦点。
       * 逐字段：每个字段各跑一轮，只写回它自己那一条；几轮都落定后把结果并成一份交回。
       */
      runRequestedValidation: (params) => {
        const e = params.event.current()
        if (e.type !== 'VALIDATE')
          return
        const { prop, context, refs } = params
        const values = context.get('values')
        const resolve = e.resolve ?? ((): void => {})
        const reject = e.reject ?? ((): void => {})

        // 整表校验
        if (e.names == null) {
          const validate = prop('validate')
          const rules = currentFormRules(params)
          // 没有规则也没有 validate：直接判通过
          if (!validate && !rules) {
            resolve({ valid: true, errors: {}, stale: false })
            return
          }
          executeValidation(
            params,
            values,
            null,
            () => runFormRules(rules, validate, values, formValidateMessages(prop('validateMessages'), prop('translations'))),
            (errors) => {
              const validated = refs.get('validatedErrors')
              validated.clear()
              for (const name of formErrorNames(errors))
                validated.add(formPathKey(name))
              context.set('errors', errors)
            },
            {
              onApplied: errors => resolve({ valid: formErrorNames(errors).length === 0, errors, stale: false }),
              onStale: () => resolve({ valid: false, errors: {}, stale: true }),
              onFailed: reject,
            },
          )
          return
        }

        const names = e.names
        // 没点名任何字段：直接判通过
        if (names.length === 0) {
          resolve({ valid: true, errors: {}, stale: false })
          return
        }
        let remaining = names.length
        let errors: FormErrors = {}
        let stale = false
        let failed: { cause: unknown } | null = null
        // 一个字段校验完：全部落定后才 resolve，有失败则 reject
        const done = (): void => {
          remaining -= 1
          if (remaining > 0)
            return
          if (failed)
            reject(failed.cause)
          else
            resolve({ valid: !stale && formErrorNames(errors).length === 0, errors, stale })
        }
        // 逐字段各跑一轮，结果合并后统一交回
        for (const name of names) {
          validateOneField(params, values, name, {
            onApplied: (all) => {
              errors = mergeFormErrors(errors, fieldResultErrors(all, name))
              done()
            },
            onStale: () => {
              stale = true
              done()
            },
            onFailed: (cause) => {
              failed ??= { cause }
              done()
            },
          })
        }
      },

      /** 只重置一个字段：值回到 defaultValues 里的那一份，错误回到 defaultErrors 里的那一条，触碰标记与在途校验一并撤掉。 */
      resetField: (params) => {
        const e = params.event.current()
        if (e.type !== 'FIELD.RESET')
          return
        const { prop, context, refs } = params
        const key = formPathKey(e.name)
        // 撤掉该字段在途的校验
        if (refs.get('validation').delete(key))
          syncValidating(params)
        refs.get('validatedErrors').delete(key)
        context.set('values', setFormPathValue(context.get('values'), e.name, getFormPathValue(prop('defaultValues'), e.name)))
        context.set('errors', mergeFormErrors(context.get('errors'), setFormPathValue({}, e.name, getFormPathValue(normalizeFormErrors(prop('defaultErrors')), e.name))))
        context.set('touched', deleteFormPathValue(context.get('touched'), e.name))
      },

      // 校验没过：通知 onInvalid
      invokeInvalid: ({ prop, event }) => {
        const e = event.current()
        if (e.type === 'VALIDATION.FAIL')
          prop('onInvalid')?.({ errors: e.errors, values: e.values })
      },

      /**
       * 提交失败后把焦点送到第一个出错的字段。
       *
       * 必须推迟一拍：这一刻宿主还没把这批错误渲上去，当场按文档序取到的是旧答案。
       * 推迟后要再确认一次仍在失败态，中途若又提交成功或被重置就不该再抢焦点。
       */
      focusFirstError: ({ refs, event, state, flush }) => {
        const e = event.current()
        if (e.type !== 'VALIDATION.FAIL')
          return
        const { errors } = e
        flush(() => {
          // 推迟期间状态变了（又提交成功或被重置）：不抢焦点
          if (state.get() !== 'invalid')
            return
          const root = refs.get('getRootEl')()
          // 无 DOM 环境（纯逻辑测试 / SSR）：状态照常转移，只是不搬焦点
          if (!root)
            return
          const name = firstFormErrorName(formFieldOrder(root), errors)
          // 没有可聚焦的出错字段时不动
          if (name != null)
            focusFormField(root, name)
        })
      },

      // 错误摘要里的链接点了就走这条。不推迟：点击那一刻 DOM 就是活的，
      // 推迟会让焦点在浏览器处理完这次点击之后才动，中间闪一下 body
      focusField: ({ refs, event }) => {
        const e = event.current()
        if (e.type === 'ERROR.FOCUS')
          focusFormField(refs.get('getRootEl')(), e.name)
      },

      // 命令式写入一条字段错误
      setFieldError: ({ context, event, refs }) => {
        const e = event.current()
        if (e.type !== 'ERROR.SET')
          return
        // 命令式写进来的这条归库外，哪怕它顶掉的是校验刚算出来的同名错误
        refs.get('validatedErrors').delete(formPathKey(e.name))
        context.set('errors', mergeFormErrors(context.get('errors'), setFormPathValue({}, e.name, e.message)))
      },

      // 清空错误表与已验证标记
      clearErrors: ({ context, refs }) => {
        refs.get('validatedErrors').clear()
        // 本来就空就别写，写一份新的空表会让受控宿主白重渲一轮
        if (formErrorNames(context.get('errors')).length === 0)
          return
        context.set('errors', {})
      },

      /**
       * 回到初始。落点取 prop 的当下值而不是挂载时的快照，
       * 宿主换了 defaultValues（如编辑另一条记录）时重置回到新的那一份。
       * 清空有效任务：还在进行的异步校验结果一律作废。
       */
      resetForm: (params) => {
        const { prop, context, refs } = params
        discardValidation(params)
        // 落回去的是 defaultErrors，那份归库外
        refs.get('validatedErrors').clear()
        context.set('values', cloneFormPathRecord(prop('defaultValues')))
        context.set('errors', normalizeFormErrors(prop('defaultErrors')))
        context.set('touched', {})
      },
    },
  },
})
