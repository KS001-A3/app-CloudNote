/** Jest 配置（jest-expo preset，§13 测试基建起点）。 */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/__tests__/**/*.test.[tj]s?(x)'],
  // domain/mock 纯 TS，无需 RN transform；expo 模块按需 ignore
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|react-navigation|@react-navigation/.*|expo-sqlite|expo-notifications|zustand|uuid)',
  ],
};
