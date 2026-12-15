/**
 * AI Tool Types and Registry
 *
 * Defines supported AI coding tools (Cursor, Codex, Antigravity)
 * and which command templates they can use.
 */

export type AITool = "cursor" | "codex" | "antigravity";

export type TemplateDir = "common" | "cursor" | "codex" | "antigravity";

export type CliFlag = "cursor" | "codex" | "antigravity";

export interface TemplateContext {
  cmdRefPrefix: "/trellis-" | "$" | "/";
  executorAI:
    | "Bash scripts or Task calls"
    | "Bash scripts or tool calls"
    | "Bash scripts or file reads";
  userActionLabel: "Slash commands" | "Skills" | "Workflows";
  agentCapable: boolean;
  hasHooks: boolean;
  cliFlag: CliFlag;
}

export interface AIToolConfig {
  name: string;
  templateDirs: TemplateDir[];
  configDir: string;
  supportsAgentSkills?: boolean;
  extraManagedPaths?: string[];
  cliFlag: CliFlag;
  defaultChecked: boolean;
  hasPythonHooks: boolean;
  templateContext: TemplateContext;
}

export const AI_TOOLS: Record<AITool, AIToolConfig> = {
  cursor: {
    name: "Cursor",
    templateDirs: ["common", "cursor"],
    configDir: ".cursor",
    cliFlag: "cursor",
    defaultChecked: true,
    hasPythonHooks: false,
    templateContext: {
      cmdRefPrefix: "/trellis-",
      executorAI: "Bash scripts or Task calls",
      userActionLabel: "Slash commands",
      agentCapable: true,
      hasHooks: false,
      cliFlag: "cursor",
    },
  },
  codex: {
    name: "Codex (also writes .agents/skills/)",
    templateDirs: ["common", "codex"],
    configDir: ".codex",
    supportsAgentSkills: true,
    cliFlag: "codex",
    defaultChecked: false,
    hasPythonHooks: false,
    templateContext: {
      cmdRefPrefix: "$",
      executorAI: "Bash scripts or tool calls",
      userActionLabel: "Skills",
      agentCapable: true,
      hasHooks: false,
      cliFlag: "codex",
    },
  },
  antigravity: {
    name: "Antigravity",
    templateDirs: ["common", "antigravity"],
    configDir: ".agents/skills",
    supportsAgentSkills: true,
    cliFlag: "antigravity",
    defaultChecked: false,
    hasPythonHooks: false,
    templateContext: {
      cmdRefPrefix: "/",
      executorAI: "Bash scripts or file reads",
      userActionLabel: "Skills",
      agentCapable: false,
      hasHooks: false,
      cliFlag: "antigravity",
    },
  },
};

export function getToolConfig(tool: AITool): AIToolConfig {
  return AI_TOOLS[tool];
}

export function getManagedPaths(tool: AITool): string[] {
  const config = AI_TOOLS[tool];
  const paths = [config.configDir];
  if (config.supportsAgentSkills && !paths.includes(".agents/skills")) {
    paths.push(".agents/skills");
  }
  if (config.extraManagedPaths) {
    paths.push(...config.extraManagedPaths);
  }
  return paths;
}

export function getTemplateDirs(tool: AITool): TemplateDir[] {
  return AI_TOOLS[tool].templateDirs;
}
