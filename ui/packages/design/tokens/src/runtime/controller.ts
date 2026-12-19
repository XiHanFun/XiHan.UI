/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type {
  ThemePreference,
  ThemeState,
  VisualEnvironmentController,
  VisualEnvironmentStorageError,
} from '@xihan-ui/core/visual-environment'
import { createVisualEnvironmentController, pickThemeState } from '@xihan-ui/core/visual-environment'

type Cleanup = () => void

interface ThemeControllerBaseOptions {
  root?: Element
  initial?: ThemePreference
  parent?: ThemeController
  win?: Window
}

export type ThemeControllerOptions = ThemeControllerBaseOptions & (
  | { storageKey?: undefined, onStorageError?: undefined }
  | { storageKey: string, onStorageError: (detail: VisualEnvironmentStorageError) => void }
)

export interface ThemeController {
  getState: () => ThemeState
  getPreference: () => Readonly<ThemePreference>
  setPreference: (patch: ThemePreference) => void
  subscribe: (fn: (state: ThemeState) => void) => Cleanup
  dispose: () => void
}

const visualByTheme = new WeakMap<ThemeController, VisualEnvironmentController>()

/** 旧五轴 API 是 VisualEnvironmentController 的明确视图，不持有独立状态或解析器。 */
export function createThemeController(opts: ThemeControllerOptions = {}): ThemeController {
  const parent = opts.parent ? visualByTheme.get(opts.parent) : undefined
  // 传了 parent 却不是 createThemeController 建出来的（查不到对应的视觉环境）：拒绝，避免挂到不认识的对象上
  if (opts.parent && !parent)
    throw new TypeError('parent 必须由 createThemeController 创建')
  const visualOptions = {
    root: opts.root,
    initial: opts.initial,
    parent,
    win: opts.win,
  }
  const visual = opts.storageKey
    ? createVisualEnvironmentController({
        ...visualOptions,
        storageKey: opts.storageKey,
        onStorageError: opts.onStorageError!,
      })
    : createVisualEnvironmentController(visualOptions)
  const controller: ThemeController = {
    getState: () => pickThemeState(visual.getState()),
    getPreference: () => {
      const preference = visual.getPreference()
      return {
        mode: preference.mode,
        brand: preference.brand,
        density: preference.density,
        dir: preference.dir,
        contrast: preference.contrast,
      }
    },
    setPreference: patch => visual.setPreference(patch),
    // 订阅五轴状态：底层视觉环境的任何变化都会回调，这里只在五轴里至少有一项变了才转给订阅者
    subscribe(fn) {
      let previous = pickThemeState(visual.getState())
      return visual.subscribe((nextVisual) => {
        const next = pickThemeState(nextVisual)
        // 五轴都没变（变的是五轴以外的视觉状态）：不打扰订阅者
        if (
          next.mode === previous.mode && next.brand === previous.brand
          && next.density === previous.density && next.dir === previous.dir
          && next.contrast === previous.contrast
        ) {
          return
        }
        previous = next
        fn(next)
      })
    },
    dispose: () => visual.dispose(),
  }
  visualByTheme.set(controller, visual)
  return controller
}
