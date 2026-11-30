import type { Fixture } from './types'
import { PORTAL_ROOT_ID } from '@xihan-ui/core'

/** 包在宿主外面的测试容器带这个标记：快照归一化时拆掉这层壳，撤销挂载时连壳一起摘。 */
export const TEST_WITHIN_ATTR = 'data-test-within'

/** 宿主 → 包着它的测试容器。 */
const wrappers = new WeakMap<Element, Element>()

function wrap(host: Element, doc: Document, within: Fixture['within']): Element {
  if (within !== 'disabled-fieldset')
    return host
  const fieldset = doc.createElement('fieldset')
  fieldset.setAttribute(TEST_WITHIN_ATTR, within)
  fieldset.setAttribute('disabled', '')
  fieldset.append(host)
  wrappers.set(host, fieldset)
  return fieldset
}

// 测试宿主的落位：portal 落点必须始终是 body 的最后一个孩子。
//
// 落点是「body 末尾的单一浮层容器」，建好之后就留在文档里不再销毁。适配器宿主要是
// 一律往 body 末尾追加，第二个用例起宿主就排到了落点后面——同一个部件在浮层里与在
// 常规流里的文档序会互换，`part[1]` 这类下标随之指向另一个元素。宿主插在落点之前，
// 文档序便恒为「常规流在前、浮层在后」，与落点自身的约定一致。
// 给了 within 时宿主先放进那种容器，容器整个插到落点之前。
export function attachHost(host: Element, doc: Document = document, within?: Fixture['within']): void {
  const outer = wrap(host, doc, within)
  const portalRoot = doc.getElementById(PORTAL_ROOT_ID)
  if (portalRoot?.parentNode === doc.body)
    doc.body.insertBefore(outer, portalRoot)
  else
    doc.body.appendChild(outer)
}

/** 摘下宿主；挂载时包过测试容器的连容器一起摘。 */
export function detachHost(host: Element | null | undefined): void {
  if (!host)
    return
  host.remove()
  wrappers.get(host)?.remove()
  wrappers.delete(host)
}
