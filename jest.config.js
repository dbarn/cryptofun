module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/__tests__/**/*.(spec|test).[tj]s?(x)'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?@?react-native|@react-navigation|expo(nent)?|@expo|expo-.*|@unimodules|unimodules-.*|@react-native-community/netinfo|react-native-svg)/)',
  ],
  testEnvironment: 'node',
};
