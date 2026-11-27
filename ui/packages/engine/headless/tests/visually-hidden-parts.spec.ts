// @vitest-environment jsdom
// 视觉隐藏的部件（活动区域、读屏回执、表单提交用的隐藏输入、变更类型的读屏文字）由连接层投影
// data-xh-visually-hidden：皮肤只有一份配方认这个角色，不再按 scope 各写一份拷贝。
import type { MachineConfig, MachineSchema, Service } from '@xihan-ui/core'
import type { ColorPickerChannel, ColorPickerServices, ColorSliderSchema, ColorSliderServices, SliderSchema } from '../src'
import { createService, normalizeProps } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { describe, expect, it } from 'vitest'
import {
  approvalMachine,
  clipboardMachine,
  colorPickerAlphaSliderProps,
  colorPickerHueSliderProps,
  colorPickerMachine,
  colorPickerRecentSwatchPickerProps,
  colorPickerSwatchPickerProps,
  colorSliderMachine,
  colorSliderSliderProps,
  colorSwatchPickerMachine,
  connectApproval,
  connectClipboard,
  connectColorPicker,
  connectDateField,
  connectDiffView,
  connectFileUpload,
  connectJsonViewer,
  connectLog,
  connectMarkdownStream,
  connectMessageFeed,
  connectPinInput,
  connectQuestionFlow,
  connectSortable,
  connectTable,
  connectTabs,
  connectTimeField,
  connectTimePicker,
  connectTimeRangePicker,
  connectToggleGroup,
  connectTree,
  dateFieldMachine,
  diffViewMachine,
  fileUploadMachine,
  jsonViewerMachine,
  logMachine,
  messageFeedMachine,
  pinInputMachine,
  questionFlowMachine,
  sliderMachine,
  sortableMachine,
  tableMachine,
  tabsMachine,
  timeFieldMachine,
  timePickerMachine,
  timeRangePickerMachine,
  toggleGroupMachine,
  treeMachine,
} from '../src'

/** 起一台机器，交给连接层取 API。 */
function api<S extends MachineSchema, A>(machine: MachineConfig<S>, connect: (service: Service<S>, normalize: typeof normalizeProps) => A, props: Partial<S['props']> = {}): A {
  const runtime = createVanillaRuntime()
  const service = createService(machine, { props: () => props as S['props'], runtime })
  runtime.start()
  return connect(service, normalizeProps)
}

/** 颜色选择器是复合服务：根机器带两条通道滑块与两组色板。 */
function colorPickerServices(): ColorPickerServices {
  const runtime = createVanillaRuntime()
  const root = createService(colorPickerMachine, { props: () => ({}), runtime })
  const slider = (channel: ColorPickerChannel): ColorSliderServices => {
    const read = channel === 'hue' ? colorPickerHueSliderProps : colorPickerAlphaSliderProps
    const bar = createService<ColorSliderSchema>(colorSliderMachine, { props: () => read(root), runtime })
    return { root: bar, slider: createService<SliderSchema>(sliderMachine, { props: () => colorSliderSliderProps(bar), runtime }) }
  }
  const services: ColorPickerServices = {
    root,
    hueSlider: slider('hue'),
    alphaSlider: slider('alpha'),
    swatchPicker: createService(colorSwatchPickerMachine, { props: () => colorPickerSwatchPickerProps(root), runtime }),
    recentSwatchPicker: createService(colorSwatchPickerMachine, { props: () => colorPickerRecentSwatchPickerProps(root), runtime }),
  }
  runtime.start()
  return services
}

const CASES: ReadonlyArray<readonly [name: string, read: () => Record<string, unknown>]> = [
  ['approval · live-region', () => api(approvalMachine, connectApproval).getLiveRegionProps()],
  ['clipboard · status', () => api(clipboardMachine, connectClipboard, { value: 'x' }).getStatusProps()],
  ['color-picker · hidden-input', () => connectColorPicker(colorPickerServices(), normalizeProps).getHiddenInputProps()],
  ['date-field · hidden-input', () => api(dateFieldMachine, connectDateField).getHiddenInputProps()],
  ['diff-view · change-label', () => api(diffViewMachine, connectDiffView).getChangeLabelProps({ change: 'added' })],
  ['file-upload · hidden-input', () => api(fileUploadMachine, connectFileUpload).getHiddenInputProps()],
  ['json-viewer · status', () => api(jsonViewerMachine, connectJsonViewer, { value: {} }).getStatusProps()],
  ['log · live-region', () => api(logMachine, (service, normalize) => connectLog(service, {}, normalize)).getLiveRegionProps()],
  ['markdown-stream · live-region', () => connectMarkdownStream({ blocks: [] }, normalizeProps).getLiveRegionProps()],
  ['message-feed · live-region', () => api(messageFeedMachine, connectMessageFeed).getLiveRegionProps()],
  ['pin-input · hidden-input', () => api(pinInputMachine, connectPinInput).getHiddenInputProps()],
  ['question-flow · live-region', () => api(questionFlowMachine, connectQuestionFlow).getLiveRegionProps()],
  ['sortable · live-region', () => api(sortableMachine, connectSortable).getLiveRegionProps()],
  ['table · live-region', () => api(tableMachine, connectTable).getLiveRegionProps()],
  ['tabs · live-region', () => api(tabsMachine, connectTabs).getLiveRegionProps()],
  ['time-field · hidden-input', () => api(timeFieldMachine, connectTimeField).getHiddenInputProps()],
  ['time-picker · hidden-input', () => api(timePickerMachine, connectTimePicker).getHiddenInputProps()],
  ['time-range-picker · hidden-input', () => api(timeRangePickerMachine, connectTimeRangePicker).getHiddenInputProps({ index: 0 })],
  ['toggle-group · hidden-input', () => api(toggleGroupMachine, connectToggleGroup).getHiddenInputProps()],
  ['tree · live-region', () => api(treeMachine, connectTree).getLiveRegionProps()],
]

describe('视觉隐藏的部件投影 data-xh-visually-hidden', () => {
  it.each(CASES)('%s', (_, read) => {
    expect(read()['data-xh-visually-hidden']).toBe('')
  })
})
