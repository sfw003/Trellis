/**
 * AI Tool Types and Registry
 *
 * Universal agent setup via `.agents/skills/` and `AGENTS.md`, natively
 * discovered by Cursor, Codex, Antigravity, and other AGENTS-compatible tools.
 */

export type AITool = "agents";

export type TemplateDir = "common";

export type CliFlag = "agents";

export interface TemplateContext {
  cmdRefPrefix: "/";
  executorAI: "Bash scripts or file reads";
  userActionLabel: "Skills";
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
  agents: {
    name: "Universal Agent (.agents/skills)",
    templateDirs: ["common"],
    configDir: ".agents/skills",
    supportsAgentSkills: true,
    cliFlag: "agents",
    defaultChecked: true,
    hasPythonHooks: false,
    templateContext: {
      cmdRefPrefix: "/",
      executorAI: "Bash scripts or file reads",
      userActionLabel: "Skills",
      agentCapable: false,
      hasHooks: false,
      cliFlag: "agents",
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
