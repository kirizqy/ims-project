import type { Config } from "jest";

const config: Config = {
  cacheDirectory: "<rootDir>/.jest-cache",
  clearMocks: true,
  moduleFileExtensions: ["js", "json", "ts"],
  preset: "ts-jest",
  rootDir: ".",
  setupFiles: ["<rootDir>/test/load-test-env.ts"],
  testEnvironment: "node",
  testMatch: ["<rootDir>/test/**/*.e2e-spec.ts"],
  testTimeout: 30000,
};

export default config;
