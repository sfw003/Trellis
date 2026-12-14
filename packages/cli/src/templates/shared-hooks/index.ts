/**
 * Shared hook templates — platform-independent Python hook scripts.
 */

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function readTemplate(relativePath: string): string {
  return readFileSync(join(__dirname, relativePath), "utf-8");
}

export interface HookScript {
  name: string;
  content: string;
}

export type SharedHookName =
  | "session-start.py"
  | "inject-shell-session-context.py"
  | "inject-workflow-state.py";

export type SharedHookPlatform = "cursor" | "codex";

export const SHARED_HOOKS_BY_PLATFORM: Record<
  SharedHookPlatform,
  readonly SharedHookName[]
> = {
  cursor: ["session-start.py", "inject-shell-session-context.py"],
  codex: ["inject-workflow-state.py"],
};

export function getAllSharedHooks(): HookScript[] {
  const files = readdirSync(__dirname)
    .filter((f) => f.endsWith(".py"))
    .sort();
  return files.map((file) => ({
    name: file,
    content: readTemplate(file),
  }));
}

export function getSharedHookScriptsForPlatform(
  platform: SharedHookPlatform,
): HookScript[] {
  const names = SHARED_HOOKS_BY_PLATFORM[platform];
  return names.map((name) => ({
    name,
    content: readTemplate(name),
  }));
}
