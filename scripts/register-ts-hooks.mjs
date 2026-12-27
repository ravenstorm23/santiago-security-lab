import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && !/\.[a-z\d]+$/iu.test(specifier)) {
      try {
        return nextResolve(`${specifier}.ts`, context);
      } catch {
        // Keep normal Node resolution for non-TypeScript imports.
      }
    }

    if (specifier.endsWith(".ts") && existsSync(new URL(specifier, context.parentURL))) {
      return nextResolve(specifier, context);
    }

    return nextResolve(specifier, context);
  },
});
