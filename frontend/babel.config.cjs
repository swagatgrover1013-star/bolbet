/*
 * Babel is used ONLY by Jest (Vite builds the app with esbuild and ignores this file).
 * Jest runs in Node, so it needs JSX + modern syntax compiled to CommonJS.
 */

// Vite exposes settings as import.meta.env.*; Node has no import.meta in CommonJS.
// This tiny plugin rewrites `import.meta.env` to `process.env` while testing.
function importMetaEnvToProcessEnv({ types: t }) {
  return {
    visitor: {
      MemberExpression(path) {
        const { object, property } = path.node;
        if (t.isMetaProperty(object) && object.meta.name === "import" && t.isIdentifier(property, { name: "env" })) {
          path.replaceWith(t.memberExpression(t.identifier("process"), t.identifier("env")));
        }
      }
    }
  };
}

module.exports = api => {
  api.cache.using(() => process.env.NODE_ENV);
  if (process.env.NODE_ENV !== "test") return {};
  return {
    presets: [
      ["@babel/preset-env", { targets: { node: "current" } }],
      ["@babel/preset-react", { runtime: "automatic" }]
    ],
    plugins: [importMetaEnvToProcessEnv]
  };
};
