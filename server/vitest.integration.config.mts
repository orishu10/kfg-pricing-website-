import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.int.test.ts'],
    globalSetup: ['src/test/globalSetup.ts'],
    env: {
      DB_NAME: process.env.TEST_DB_NAME || 'kfg_test',
      DATABASE_URL: '',
      DB_SSL: 'false',
      JWT_SECRET: 'integration-test-secret',
      SMTP_HOST: '',
      CLIENT_ORIGIN: '',
    },
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 60000,
  },
});
