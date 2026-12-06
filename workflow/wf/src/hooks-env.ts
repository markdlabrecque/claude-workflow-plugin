import type { Config } from './config.ts';
import { branchName, runDir, worktreePath } from './paths.ts';

/** Environment for worktree.setup, worktree.teardown and gate commands. */
export function hookEnv(repo: string, cfg: Config, runId: string, ticket: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    WF_RUN_ID: runId,
    WF_TICKET: ticket,
    WF_BRANCH: branchName(cfg, runId, ticket),
    WF_WORKTREE: worktreePath(repo, cfg, runId, ticket),
    WF_RUN_DIR: runDir(repo, runId),
    WF_INTEGRATION_ROOT: repo,
  };
}
