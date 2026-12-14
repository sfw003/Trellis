import path from "node:path";

import { DIR_NAMES, PATHS } from "../constants/paths.js";
import { copyTrellisDir } from "../templates/extract.js";
import {
  workflowMdTemplate,
  configYamlTemplate,
  gitignoreTemplate,
} from "../templates/trellis/index.js";
import { writeFile, ensureDir } from "../utils/file-writer.js";
import { replacePythonCommandLiterals } from "./shared.js";
import {
  type ProjectType,
  type DetectedPackage,
} from "../utils/project-detector.js";

export interface WorkflowOptions {
  projectType?: ProjectType;
  packages?: DetectedPackage[];
  workflowMdOverride?: string;
}

const PROJECT_SPEC = `# Project Spec

Short project-wide rules that apply across all tasks.

- Add or edit rules only when the user explicitly asks.
- Fixed step-by-step procedures for specific situations belong in a project skill, not here.
`;

/**
 * Create the minimal `.trellis/` directory structure:
 * - `.trellis/scripts/` — Python task & context scripts
 * - `.trellis/workflow.md` — active development workflow
 * - `.trellis/config.yaml` & `.trellis/.gitignore`
 * - `.trellis/tasks/` — task tracking directory
 * - `.trellis/spec/spec.md` — single project-wide spec file
 */
export async function createWorkflowStructure(
  cwd: string,
  options?: WorkflowOptions,
): Promise<void> {
  const workflowMd = options?.workflowMdOverride ?? workflowMdTemplate;

  ensureDir(path.join(cwd, DIR_NAMES.WORKFLOW));

  await copyTrellisDir("scripts", path.join(cwd, PATHS.SCRIPTS), {
    executable: true,
  });

  await writeFile(
    path.join(cwd, PATHS.WORKFLOW_GUIDE_FILE),
    replacePythonCommandLiterals(workflowMd),
  );

  await writeFile(
    path.join(cwd, DIR_NAMES.WORKFLOW, ".gitignore"),
    gitignoreTemplate,
  );

  await writeFile(
    path.join(cwd, DIR_NAMES.WORKFLOW, "config.yaml"),
    configYamlTemplate,
  );

  ensureDir(path.join(cwd, PATHS.TASKS));

  ensureDir(path.join(cwd, PATHS.SPEC));
  await writeFile(path.join(cwd, PATHS.SPEC, "spec.md"), PROJECT_SPEC);
}
