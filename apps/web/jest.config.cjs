const nextJest = require('next/jest');

const createJestConfig = nextJest({ dir: './' });

const createConfig = createJestConfig({
  testEnvironment: 'jsdom',
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
});

/** @returns {Promise<import('jest').Config>} */
module.exports = async () => ({
  ...(await createConfig()),
  // marked는 ESM만 제공해 Jest에서 변환해야 한다.
  transformIgnorePatterns: ['/node_modules/(?!(.pnpm|marked)/)'],
});
