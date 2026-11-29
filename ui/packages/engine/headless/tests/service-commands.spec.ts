// 命令式服务的命令面：通知的 create / 语气糖 / loading / promise，确认框的 confirm 与四个告知框。
// 三端的服务都建在这两份上，判据只看交给控制器的是什么、命令之后有没有通知宿主重绘。
import type { DialogServiceConfirmSpec, DialogServiceController, NotificationOptions, NotificationServiceController } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { dialogServiceCommands, dialogServiceConfirmSpec, notificationServiceCommands } from '../src'

function fakeNotificationController() {
  const created: Array<[NotificationOptions, (() => void) | undefined]> = []
  const tracked: Array<{ loading: NotificationOptions, success: (v: unknown) => unknown, error: (r: unknown) => unknown }> = []
  const controller = {
    create: vi.fn((record: NotificationOptions, onAction?: () => void) => {
      created.push([record, onAction])
      return `n${created.length}`
    }),
    update: vi.fn(),
    dismiss: vi.fn(),
    dismissAll: vi.fn(),
    trackPromise: vi.fn(<T>(input: Promise<T>, loading: NotificationOptions, success: (v: T) => unknown, error: (r: unknown) => unknown) => {
      tracked.push({ loading, success: success as (v: unknown) => unknown, error })
      return input
    }),
  }
  return { controller: controller as unknown as NotificationServiceController<NotificationOptions, Partial<NotificationOptions>>, raw: controller, created, tracked }
}

describe('notificationServiceCommands', () => {
  it('create 把 onAction 摘出来单独交，记录里只留文案', () => {
    const { controller, created } = fakeNotificationController()
    const onAction = (): void => {}
    const id = notificationServiceCommands(controller).create({ title: '已保存', actionLabel: '撤销', onAction })
    expect(id).toBe('n1')
    expect(created[0]).toEqual([{ title: '已保存', actionLabel: '撤销' }, onAction])
  })

  it('语气糖与 loading 各带各的语气与标题', () => {
    const { controller, created } = fakeNotificationController()
    const commands = notificationServiceCommands(controller)
    commands.info('一')
    commands.success('二')
    commands.warning('三')
    commands.danger('四', { description: '说明' })
    commands.loading('五')
    expect(created.map(([record]) => record)).toEqual([
      { tone: 'info', title: '一' },
      { tone: 'success', title: '二' },
      { tone: 'warning', title: '三' },
      { tone: 'danger', title: '四', description: '说明' },
      { loading: true, title: '五' },
    ])
  })

  it('promise 三态：先 loading，落定改写为 success / danger，标题可以是函数', async () => {
    const { controller, tracked } = fakeNotificationController()
    const input = vi.fn(async () => 3)
    await expect(notificationServiceCommands(controller).promise(input, {
      loading: '上传中',
      success: n => `传了 ${n} 个`,
      error: '失败',
      description: '说明',
    })).resolves.toBe(3)
    expect(input).toHaveBeenCalledTimes(1)
    expect(tracked[0]!.loading).toEqual({ loading: true, title: '上传中', description: '说明' })
    expect(tracked[0]!.success(3)).toEqual({ loading: false, tone: 'success', title: '传了 3 个' })
    expect(tracked[0]!.error(new Error('x'))).toEqual({ loading: false, tone: 'danger', title: '失败' })
  })

  it('改动队列的每条命令之后都通知宿主一次', async () => {
    const { controller } = fakeNotificationController()
    const after = vi.fn()
    const commands = notificationServiceCommands(controller, after)
    commands.create()
    commands.success('一')
    commands.update('n1', { title: '改' })
    commands.dismiss('n1')
    commands.dismissAll()
    await commands.promise(Promise.resolve(1), { loading: '…', success: '好', error: '坏' })
    expect(after).toHaveBeenCalledTimes(6)
  })
})

type Spec = DialogServiceConfirmSpec<string, string>

function fakeDialogController() {
  const requests: Spec[] = []
  const controller = {
    request: vi.fn(async (spec: Spec) => {
      requests.push(spec)
      return true
    }),
  }
  return { controller: controller as unknown as DialogServiceController<Spec>, requests }
}

describe('dialogServiceCommands', () => {
  it('confirm 带取消按钮，语气缺省 brand，按钮文案没给就取服务的', async () => {
    const { controller, requests } = fakeDialogController()
    const commands = dialogServiceCommands<string, string, Spec>(controller, { okText: '好', cancelText: '算了' })
    await expect(commands.confirm({ title: '删除？' })).resolves.toBe(true)
    await commands.confirm({ title: '清空？', tone: 'danger', okText: '清空', badge: 'warning' })
    expect(requests[0]).toMatchObject({ title: '删除？', tone: 'brand', okText: '好', cancelText: '算了', showCancel: true })
    expect(requests[1]).toMatchObject({ tone: 'danger', okText: '清空', cancelText: '算了', badge: 'warning' })
  })

  it('四个告知框没有取消按钮，徽记跟预设走，error 对 danger 语气', async () => {
    const { controller, requests } = fakeDialogController()
    const commands = dialogServiceCommands<string, string, Spec>(controller, { okText: '好' })
    await expect(commands.info({ title: '一' })).resolves.toBeUndefined()
    await commands.success({ title: '二' })
    await commands.warning({ title: '三' })
    await commands.error({ title: '四', okText: '知道了' })
    expect(requests.map(r => [r.badge, r.tone, r.showCancel])).toEqual([
      ['info', 'info', false],
      ['success', 'success', false],
      ['warning', 'warning', false],
      ['error', 'danger', false],
    ])
    expect(requests[3]!.okText).toBe('知道了')
  })

  it('dialogServiceConfirmSpec 把动作原样带过去', () => {
    const onOk = (): boolean => false
    const onActionError = (): void => {}
    expect(dialogServiceConfirmSpec({ title: '一', content: '正文', onOk, onActionError }, {})).toEqual({
      title: '一',
      content: '正文',
      tone: 'brand',
      okText: undefined,
      cancelText: undefined,
      showCancel: true,
      badge: undefined,
      onOk,
      onActionError,
    })
  })
})
