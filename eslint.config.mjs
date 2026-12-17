// @ts-check
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import prettier from "eslint-config-prettier";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

/**
 * Reglas de límites entre paquetes:
 *  - web no importa api (ni al revés).
 *  - shared es puro: sin React, Next, Nest ni módulos de Node.
 */
const webBoundaries = {
  "no-restricted-imports": [
    "error",
    {
      patterns: [
        {
          group: ["@shirtstudio/api", "@shirtstudio/api/*"],
          message: "web no puede importar api.",
        },
        { group: ["**/api/**"], message: "web no puede importar api (también por ruta relativa)." },
      ],
    },
  ],
};

const apiBoundaries = {
  "no-restricted-imports": [
    "error",
    {
      patterns: [
        {
          group: ["@shirtstudio/web", "@shirtstudio/web/*"],
          message: "api no puede importar web.",
        },
        { group: ["**/web/**"], message: "api no puede importar web (también por ruta relativa)." },
        {
          group: ["react", "react/*", "react-dom", "react-dom/*", "next", "next/*"],
          message: "api no usa React ni Next.",
        },
      ],
    },
  ],
};

const sharedBoundaries = {
  "no-restricted-imports": [
    "error",
    {
      patterns: [
        {
          group: ["react", "react/*", "react-dom", "react-dom/*"],
          message: "shared no depende de React.",
        },
        { group: ["next", "next/*"], message: "shared no depende de Next." },
        { group: ["@nestjs/*"], message: "shared no depende de Nest." },
        { group: ["@shirtstudio/web", "@shirtstudio/api"], message: "shared no depende de apps." },
        { group: ["node:*"], message: "shared no importa módulos de Node." },
      ],
      paths: [
        { name: "fs", message: "shared no hace E/S." },
        { name: "path", message: "shared no hace E/S." },
      ],
    },
  ],
};

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/coverage/**",
      "**/next-env.d.ts",
      "apps/api/src/generated/**",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,

  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },

  {
    files: ["apps/web/**/*.{ts,tsx}"],
    extends: [...nextCoreWebVitals],
    languageOptions: { globals: { ...globals.browser } },
    settings: { next: { rootDir: "apps/web" } },
    rules: webBoundaries,
  },

  {
    files: ["apps/api/**/*.ts"],
    rules: apiBoundaries,
  },

  {
    files: ["packages/shared/**/*.ts"],
    rules: sharedBoundaries,
  },

  {
    files: ["**/*.{js,mjs,cjs}"],
    ...tseslint.configs.disableTypeChecked,
  },

  // Prettier al final: desactiva reglas de formato que chocan.
  prettier,
);
