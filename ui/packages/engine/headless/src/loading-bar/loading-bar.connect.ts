/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { LoadingBarApi, LoadingBarSchema } from './loading-bar.types'
import { DATA_INERT_EXEMPT, dataAttr } from '@xihan-ui/core'
import { LOADING_BAR_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'
import { loadingBarAnatomy } from './loading-bar.anatomy'
import { LOADING_BAR_HEIGHT, resolveLoadingBarFadeDuration } from './loading-bar.machine'
import { clampLoadingBarValue, isLoadingBarDeterminate, LOADING_BAR_MAX } from './loading-bar.trickle'

const parts = loadingBarAnatomy.build()

/** 厚度归一：数字按像素，字符串原样，缺省用默认值。 */
function toBlockSize(height: string | number | undefined): string {
  // 数字按像素
  if (typeof height === 'number')
    return `${height}px`
  return height ?? LOADING_BAR_HEIGHT
}

/** 连接加载条：相位取自状态机，进度夹进 0–100，不确定进度时不报 aria-valuenow。 */
export function connectLoadingBar<T extends PropTypes>(
  service: Service<LoadingBarSchema>,
  normalize: NormalizeProps<T>,
): LoadingBarApi<T> {
  const { state, prop, context, scope } = service
  const translations = resolveTranslations(LOADING_BAR_EN_US, prop('translations'))
  const fade = resolveLoadingBarFadeDuration(prop('fadeDuration'))

  // 相位即机器状态：idle 收起，loading / complete / finishing 都算在场
  const phase = state.get()
  const visible = phase !== 'idle'
  const determinate = isLoadingBarDeterminate(prop('value'))
  const value = clampLoadingBarValue(context.get('value'))

  return {
    phase,
    value,
    visible,
    indeterminate: !determinate,

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 机器按 id 找到它，等它的淡出过渡播完再收尾
      'id': scope.partId('loading-bar', 'root'),
      'role': 'progressbar',
      // progressbar 没有可见标题，可及名字只能由这里给
      'aria-label': translations.root,
      'aria-valuemin': '0',
      'aria-valuemax': String(LOADING_BAR_MAX),
      // 不确定进度按规范省略 aria-valuenow
      'aria-valuenow': determinate ? String(value) : undefined,
      'data-state': phase,
      'data-tone': prop('tone'),
      'data-indeterminate': dataAttr(!determinate),
      // 模态浮层藏起背景时跳过这棵子树：进度条是全局的，
      // 对话框开着时它照旧要可见、role=progressbar 也要留在无障碍树里
      [DATA_INERT_EXEMPT]: '',
      // 收起时留着节点，只加 hidden
      'hidden': !visible || undefined,
      // 厚度由连接层写内联样式；给了淡出时长就写进皮肤的淡出时长槽，机器等的正是这一段
      'style': {
        'blockSize': toBlockSize(prop('height')),
        '--xh-loading-bar-fade': fade === undefined ? '' : `${fade}ms`,
      },
    }),

    getTrackProps: () => normalize.element({
      ...parts.track.attrs,
      'data-state': phase,
    }),

    getRangeProps: () => normalize.element({
      ...parts.range.attrs,
      // 机器按 id 找到它，等冲向满格的平移播完才开始淡出
      'id': scope.partId('loading-bar', 'range'),
      'data-state': phase,
      // 交出 0–1 的比例，皮肤据此把铺满的进度段平移到位
      'style': { '--xh-_loading-bar-value': String(value / 100) },
    }),

    // 亮边贴在进度段末端，是纯装饰：进度值由 root 的 aria-valuenow 报出
    getPegProps: () => normalize.element({
      ...parts.peg.attrs,
      'aria-hidden': true,
      'data-state': phase,
    }),
  }
}
