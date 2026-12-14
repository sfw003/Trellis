/**
 * Markdown templates for Trellis workflow
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function readLocalTemplate(filename: string): string {
  const filePath = join(__dirname, filename);
  return readFileSync(filePath, "utf-8");
}

export const agentsMdContent: string = readLocalTemplate("agents.md");

export const workflowGitignoreContent: string =
  readLocalTemplate("gitignore.txt");
