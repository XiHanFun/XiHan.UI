/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { AffixApi, AffixSchema } from './affix.types'
import { dataAttr } from '@xihan-ui/core'
import { affixAnatomy } from './affix.anatomy'

const parts = affixAnatomy.build()

/** 吸附的连接层：按「吸住 / 释放」状态与量测结果，产出占位根的高度和内容的固定定位数值。 */
export function connectAffix<T extends PropTypes>(
  service: Service<AffixSchema>,
  normalize: NormalizeProps<T>,
): AffixApi<T> {
  const { state, context } = service

  const affixed = state.matches('affixed')
  const pin = context.get('pin')
  const placeholder = context.get('placeholder')
  const pinned = affixed ? pin : null

  return {
    affixed,

    // 占位盒只在吸住时撑高：常规流里它本来就是内容自己的高度，写死反而挡住内容变化
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      style: { blockSize: affixed && placeholder ? `${placeholder.height}px` : '' },
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'data-fixed': dataAttr(affixed),
      // 四个键每帧写全，用不上的写空串清掉；position 由皮肤按 data-fixed 给，这里只写数字
      'style': {
        top: pinned?.side === 'top' ? `${pinned.offset}px` : '',
        bottom: pinned?.side === 'bottom' ? `${pinned.offset}px` : '',
        left: pinned ? `${pinned.left}px` : '',
        width: pinned ? `${pinned.width}px` : '',
      },
    }),
  }
}
