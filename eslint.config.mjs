import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const eslintConfig = [...nextCoreWebVitals, ...nextTypescript, {
  rules: {
    // TypeScript rules
    "@typescript-eslint/no-explicit-any": "off",
    "@typescript-eslint/no-unused-vars": "off",
    "@typescript-eslint/no-non-null-assertion": "off",
    "@typescript-eslint/ban-ts-comment": "off",
    "@typescript-eslint/prefer-as-const": "off",
    "@typescript-eslint/no-unused-disable-directive": "off",
    
    // React rules
    "react-hooks/exhaustive-deps": "off",
    "react-hooks/purity": "off",
    "react/no-unescaped-entities": "off",
    "react/display-name": "off",
    "react/prop-types": "off",
    "react-compiler/react-compiler": "off",
    
    // Next.js rules
    "@next/next/no-img-element": "off",
    "@next/next/no-html-link-for-pages": "off",
    
    // General JavaScript rules
    "prefer-const": "off",
    "no-unused-vars": "off",
    "no-console": "off",
    "no-debugger": "off",
    "no-empty": "off",
    "no-irregular-whitespace": "off",
    "no-case-declarations": "off",
    "no-fallthrough": "off",
    "no-mixed-spaces-and-tabs": "off",
    "no-redeclare": "off",
    "no-undef": "off",
    "no-unreachable": "off",
    "no-useless-escape": "off",
  },
}, {
  ignores: ["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts", "examples/**", "skills", ".backup-original/**", "scripts/dev-tools/**", "public/pos-bridge/**", "public/sw.js", "download/**", "mini-services/**", "public/api-docs/vendor/**", "public/**/*.min.js", "backups/**", "*.tsbuildinfo",
  // R14-I: پوشهٔ desktop — پروژهٔ مستقل Electron (JS خالص/CommonJS با package.json خودش)؛
  // قواعد TS این پروژهٔ وب روی آن اعمال نشود (تأیید کیفیت desktop با node --check و test.js خودش است)
  "desktop/**",
  // v64-lint-clean: اسکریپت‌های یک‌بارمصرف توسعه/پروب (CommonJS با require) —
  // بخشی از اپ نیستند؛ خطاهای آنها فقط نویز گزارش کیفی است. به‌جای حذف
  // (که تاریخچهٔ گیت را کثیف می‌کند) از lint مستثنا شدند.
  "offline-app/**", "scripts/_*.cjs", "scripts/_*.mjs", "scripts/blog-content-v5/_*.cjs", "scripts/blog-content-v5/_*.ts", "scripts-tmp/**", "scripts/rental-longform-content-v4/*.mjs"]
}];

export default eslintConfig;
