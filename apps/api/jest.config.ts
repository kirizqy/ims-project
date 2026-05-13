import type { Config } from "jest";

const config: Config = {
  cacheDirectory: "<rootDir>/.jest-cache",
  clearMocks: true,
  moduleFileExtensions: ["js", "json", "ts"],
  preset: "ts-jest",
  rootDir: ".",
  testEnvironment: "node",
  testMatch: ["<rootDir>/src/**/*.spec.ts"],
};

export default config;
