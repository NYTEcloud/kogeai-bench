import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export async function resolve(specifier, context, nextResolve) {
  const bare = specifier.split("?")[0];
  const extensionless = specifier.startsWith(".") && !/\.[A-Za-z0-9]+$/.test(bare);
  if (extensionless && context.parentURL) {
    for (const ext of [".ts", ".js", ".mjs", ".jsx", ".tsx"]) {
      try {
        const candidate = new URL(bare + ext, context.parentURL);
        if (existsSync(fileURLToPath(candidate))) {
          return nextResolve(bare + ext, context);
        }
      } catch {
        // try next
      }
    }
  }
  return nextResolve(specifier, context);
}
