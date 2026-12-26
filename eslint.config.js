// Config de ESLint de la raíz: lint-staged y el editor la usan para los
// archivos sueltos. Cada package tiene la suya, que reusa la misma base.
import { juntada } from "@juntada/config/eslint";

export default juntada({ tsconfigRootDir: import.meta.dirname });
