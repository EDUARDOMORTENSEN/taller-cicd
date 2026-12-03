// Configuración de Jest para un proyecto NestJS en ESM ("type": "module")
// rootDir = backend, para que las rutas de --collectCoverageFrom y --runTestsByPath
// se escriban como en la guía (src/persona/...).
/** @type {import('jest').Config} */
export default {
  rootDir: '.',
  roots: ['<rootDir>/src'],
  testEnvironment: 'node',
  verbose: true,
  testRegex: '.*\\.spec\\.ts$',
  moduleFileExtensions: ['js', 'json', 'ts'],
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: '<rootDir>/tsconfig.jest.json' }],
  },
  // Los imports ESM usan extensión .js; Jest debe resolverlos al archivo .ts
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'json-summary'],
};
