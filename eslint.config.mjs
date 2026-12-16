import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
	{ ignores: [".next/**", "out/**", "coverage/**", "next-env.d.ts", "note/**", "data/**"] },
	...compat.extends("next/core-web-vitals", "next/typescript"),
	{ files: ["scripts/**/*.cjs"], rules: { "@typescript-eslint/no-require-imports": "off" } }
];

export default config;
