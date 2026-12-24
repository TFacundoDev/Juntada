import { juntada } from "./eslint/index.js";

export default [
  { ignores: ["src/__tests__/fixtures/**"] },
  ...juntada({ tsconfigRootDir: import.meta.dirname }),
];
