module.exports = {
  testRunner: 'jest',
  runnerConfig: 'e2e/jest.config.js',
  apps: {
    'expo.android': {
      type: 'expo',
      options: {
        expoCli: 'npx expo',
      },
    },
  },
  devices: {
    emulator: {
      type: 'android.emulator',
      device: {
        avdName: 'Pixel_6_API_34',
      },
    },
  },
  configurations: {
    'expo.android': {
      device: 'emulator',
      app: 'expo.android',
    },
  },
};
