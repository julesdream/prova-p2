/** Teste de ponta a ponta (Selenium). Exige MySQL, back-end e front-end em execução. */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['<rootDir>/tests/e2e/**/*.e2e.test.js'],
  testTimeout: 60000,
};
