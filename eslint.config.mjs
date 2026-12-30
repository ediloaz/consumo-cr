import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const frameworkModules = ["react", "react-dom", "next"];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  { rules: { "no-console": "error" } },
  {
    // The domain layer is pure TypeScript: no UI framework may leak into it.
    files: ["src/domain/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: frameworkModules.map((name) => ({
            name,
            message: "src/domain must stay framework-free.",
          })),
          patterns: [
            {
              group: frameworkModules.map((name) => `${name}/*`),
              message: "src/domain must stay framework-free.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "coverage/**", "next-env.d.ts"]),
]);
