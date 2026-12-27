// @xihan-ui/eslint-config —— 在 @antfu/eslint-config 之上做最小定制。
// 边界（layers）门禁由 dependency-cruiser 负责（见 .dependency-cruiser.cjs）；
// 此处只保留 antfu 基线 + 若干项目约定。
import antfu from '@antfu/eslint-config'

/**
 * @param {import('@antfu/eslint-config').OptionsConfig} [options]
 * @param {...any} userConfigs
 */
export default function xihanUi(options = {}, ...userConfigs) {
  return antfu(
    {
      type: 'lib',
      vue: true,
      typescript: true,
      stylistic: {
        indent: 2,
        quotes: 'single',
        semi: false,
      },
      ...options,
    },
    {
      rules: {
        // 库分发禁止 console（保留 warn/error）
        'no-console': ['warn', { allow: ['warn', 'error'] }],
        // 换行由作者按语义断，不按长度统一重排
        'antfu/reasonable-newline': 'off',
        // 库里的 typeof 判断多半在探测运行环境有没有这项能力，缺能力不是参数类型错误
        'unicorn/prefer-type-error': 'off',
      },
    },
    {
      // 工程脚本与 .mjs CLI：允许 console/process，放宽风格
      files: ['**/*.mjs', 'tooling/**', '*.config.*'],
      rules: {
        'no-console': 'off',
        'node/prefer-global/process': 'off',
        'style/max-statements-per-line': 'off',
        'ts/explicit-function-return-type': 'off',
        'jsdoc/require-returns-description': 'off',
        'jsdoc/require-property-description': 'off',
      },
    },
    {
      // catalog 有意按类别分组注释（非字母序）且前瞻声明整套依赖栈
      files: ['pnpm-workspace.yaml'],
      rules: {
        'yaml/sort-keys': 'off',
        'pnpm/yaml-no-unused-catalog-item': 'off',
      },
    },
    {
      // foundation 必须框架无关：engine 组整组 + 设计令牌不得 import 任何框架库
      // （含 import type——框架特定代码一律放各适配器包 vue/wc/...）。这是"框架无关"的机读门禁。
      files: ['packages/engine/*/src/**/*.ts', 'packages/design/tokens/src/**/*.ts'],
      rules: {
        'no-restricted-imports': ['error', {
          patterns: [{
            group: [
              'vue',
              '@vue/*',
              'react',
              'react-dom',
              'react/*',
              'react-dom/*',
              'preact',
              'preact/*',
              'svelte',
              'svelte/*',
              'solid-js',
              'solid-js/*',
              'lit',
              'lit/*',
              'lit-html',
              'lit-element',
              '@lit/*',
              '@lit-labs/*',
              '@angular/*',
            ],
            message: 'foundation 层必须框架无关：不得 import 框架库；框架特定代码放对应适配器包（@xihan-ui/vue、@xihan-ui/web-components 等）。',
          }],
        }],
      },
    },
    ...userConfigs,
  )
}
