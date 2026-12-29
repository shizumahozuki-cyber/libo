import { FlatCompat } from "@eslint/eslintrc";
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });
export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      // Copy uses natural apostrophes ("you're", "Lola's"); React renders them safely.
      "react/no-unescaped-entities": "off",
      // Media is served by our own pipeline as re-encoded WebP + thumbnails with lazy loading.
      "@next/next/no-img-element": "off",
    },
  },
  { ignores: [".next/**", "node_modules/**", "storage/**", "playwright-report/**", "test-results/**", "scripts/**"] },
];
