// Transformer Jest: sama dengan preset jest-expo, ditambah plugin kecil yang mengubah `import(x)` menjadi
// `Promise.resolve().then(() => require(x))`. Tanpa ini Jest (CJS, tanpa --experimental-vm-modules) melempar
// "A dynamic import callback was invoked without --experimental-vm-modules" untuk kode app yang memakai import() dinamis.
const babelJest = require("babel-jest").default ?? require("babel-jest");
const { resolveBabelOptions } = require("jest-expo/src/resolveBabelOptions");

const dynamicImportToRequire = ({ types: t }) => ({
  name: "dynamic-import-to-require",
  visitor: {
    CallExpression(path) {
      if (path.node.callee.type !== "Import") return;
      const [source] = path.node.arguments;
      path.replaceWith(
        t.callExpression(
          t.memberExpression(
            t.callExpression(t.memberExpression(t.identifier("Promise"), t.identifier("resolve")), []),
            t.identifier("then"),
          ),
          [t.arrowFunctionExpression([], t.callExpression(t.identifier("require"), [source]))],
        ),
      );
    },
  },
});

const options = resolveBabelOptions(process.cwd());
module.exports = babelJest.createTransformer({ ...options, plugins: [dynamicImportToRequire] });
