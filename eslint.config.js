const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  { ignores: ["dist/*", "example/**"] },
  {
    // Test memakai require() untuk jest.isolateModules dan mock yang di-load ulang.
    files: ["**/__tests__/**", "jest.setup.ts", "jest.transform.js"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
]);
