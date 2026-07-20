/**
 * ESLint flat config（ESLint 9 + eslint-config-expo 57）。
 *
 * 依赖方向强制（v1.1 §7 依赖规则 / 共识 C6/C7）——架构防腐从第一天：
 * ① UI 层不可直接 import data/integrations 实现 → 通过 DI 注入接口
 * ② domain 层零 Expo/RN 依赖 → 保持纯 TS 可在 Node 单测
 *
 * 依赖规则（单向）：UI(screens/components/store) → domain(ports/usecases) ← data/integrations(实现)
 * 装配点 src/app/di.ts 不受限（它的职责就是 import 实现并注入接口）。
 */

const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/**',
      '.expo/**',
      'web-build/**',
      'node_modules/**',
      'coverage/**',
      'assets/**',
    ],
  },
  // ① UI 层不可直接 import data/integrations 实现（C6）
  {
    files: [
      'src/screens/**/*.{ts,tsx}',
      'src/components/**/*.{ts,tsx}',
      'src/store/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/data/**', '@/data/**'],
              message:
                'UI 层不可直接 import data 实现，通过 DI 注入接口（v1.1 §7 依赖规则 / C6）',
            },
            {
              group: ['**/integrations/**', '@/integrations/**'],
              message:
                'UI 层不可直接 import integrations 实现，通过 DI 注入接口（v1.1 §7 依赖规则 / C6）',
            },
          ],
        },
      ],
    },
  },
  // ② domain 层零 Expo/RN 依赖（C7），保持纯 TS 可在 Node 单测
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'expo',
                'expo-*',
                'react-native',
                'react',
                'react-dom',
                '@react-navigation/*',
                '@react-native-community/*',
                'zustand',
                'uuid',
              ],
              message: 'domain 层零 Expo/RN 依赖（C7），保持纯 TS 可在 Node 单测',
            },
          ],
        },
      ],
    },
  },
]);
