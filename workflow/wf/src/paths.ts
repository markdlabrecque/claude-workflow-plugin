import { join } from 'node:path';
import type { Config } from './config.ts';
import { WfError } from './errors.ts';

export function checkRunId(runId: string): string {
  if (!/^[A-Za-z0-9._-]+$/.test(runId)) throw new WfError('bad_argument', `invalid run id "${runId}"`);
  return runId;
}

export function checkTicket(ticket: string): string {
  const t = ticket.replace(/^#/, '');
  if (!/^\d+$/.test(t)) throw new WfError('bad_argument', `invalid ticket "${ticket}", expected an issue number`);
  return t;
}

export const runsRoot = (repo: string) => join(repo, '.claude', 'workflow-runs');
export const runDir = (repo: string, runId: string) => join(runsRoot(repo), checkRunId(runId));
export const ticketDir = (repo: string, runId: string, ticket: string) => join(runDir(repo, runId), checkTicket(ticket));
export const activeRunFile = (repo: string) => join(runsRoot(repo), 'active');

export const branchName = (cfg: Config, runId: string, ticket: string) =>
  `${cfg.branchPrefix}/${checkRunId(runId)}/${checkTicket(ticket)}`;

export const worktreePath = (repo: string, cfg: Config, runId: string, ticket: string) =>
  join(repo, cfg.worktree.root, checkRunId(runId), checkTicket(ticket));
