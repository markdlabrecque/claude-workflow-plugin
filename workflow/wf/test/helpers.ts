import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FakeData } from '../src/tracker/fake.ts';

// Isolate every git call in the tests from the person's own git config and hooks
// (a global post-commit hook must not log test commits).
Object.assign(process.env, {
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_COUNT: '2',
  GIT_CONFIG_KEY_0: 'core.hooksPath',
  GIT_CONFIG_VALUE_0: '/dev/null',
  GIT_CONFIG_KEY_1: 'init.defaultBranch',
  GIT_CONFIG_VALUE_1: 'main',
  GIT_AUTHOR_NAME: 'wf test',
  GIT_AUTHOR_EMAIL: 'wf@example.test',
  GIT_COMMITTER_NAME: 'wf test',
  GIT_COMMITTER_EMAIL: 'wf@example.test',
  WF_RETRY_DELAY_MS: '0',
});

export const WF_BIN = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'wf.ts');

export function sh(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

export function tmp(prefix = 'wf-test-'): string {
  return realpathSync(mkdtempSync(join(tmpdir(), prefix)));
}

export const WORKFLOW_YAML = `version: 1
defaults:
  max_parallel: 2
tracker:
  labels:
    in_progress: "wf::in-progress"
    done: "wf::done"
gates:
  test: "test ! -f FAIL"
  lint: "true"
start: implement
stages:
  implement:
    mission: Implement {{ticket.ref}} on {{branch}}.
    next: verify
  verify:
    gates: [test, lint]
    outcomes: { pass: review, fail: implement }
    max_visits: 3
  review:
    mission: Review {{branch}}.
    model: opus
    effort: high
    outcomes: { approve: merge, changes: implement }
merge:
  on_gate_fail: implement
`;

/** A repository on main with a workflow file, a gitignore for run data, and one commit. */
export function makeRepo(yaml = WORKFLOW_YAML): string {
  const repo = tmp('wf-repo-');
  sh(repo, 'init', '-q', '-b', 'main');
  mkdirSync(join(repo, '.claude'), { recursive: true });
  writeFileSync(join(repo, '.claude', 'workflow.yaml'), yaml);
  writeFileSync(join(repo, '.gitignore'), '.claude/workflow-runs/\n.claude/worktrees/\n');
  writeFileSync(join(repo, 'shared.txt'), 'line 1\nline 2\nline 3\n');
  sh(repo, 'add', '-A');
  sh(repo, 'commit', '-q', '-m', 'initial');
  return repo;
}

export function commitFile(cwd: string, file: string, content: string, message = `edit ${file}`): string {
  mkdirSync(dirname(join(cwd, file)), { recursive: true });
  writeFileSync(join(cwd, file), content);
  sh(cwd, 'add', file);
  sh(cwd, 'commit', '-q', '-m', message);
  return sh(cwd, 'rev-parse', 'HEAD');
}

export function fakeTracker(data: Partial<FakeData> = {}): string {
  const file = join(tmp('wf-tracker-'), 'tracker.json');
  const full: FakeData = {
    host: 'gitlab.example.test',
    project: 'group/app',
    labels: ['wf::in-progress', 'wf::done'],
    issues: {},
    ...data,
  };
  writeFileSync(file, JSON.stringify(full, null, 2));
  return file;
}

export function writeTicketJson(repo: string, runId: string, ticket: string, title = `Ticket ${ticket}`) {
  const dir = join(repo, '.claude', 'workflow-runs', runId, ticket);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, 'ticket.json'),
    JSON.stringify({ ref: `#${ticket}`, key: `group/app#${ticket}`, title, url: `https://example.test/${ticket}` }),
  );
}

export function runWf(args: string[], opts: { cwd: string; env?: NodeJS.ProcessEnv }) {
  const r = spawnSync(process.execPath, [WF_BIN, ...args], {
    cwd: opts.cwd,
    env: { ...process.env, ...opts.env },
    encoding: 'utf8',
  });
  let json: any = null;
  try {
    json = JSON.parse(r.stdout);
  } catch {
    // Usage text, not JSON.
  }
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, json };
}
