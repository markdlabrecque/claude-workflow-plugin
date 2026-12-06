# wf

The deterministic half of the ticket workflow mod: config validation, tracker reads and label writes,
the dependency graph, worktrees, gates and the gated `--no-ff` merge. The mod calls it; you can also run it
by hand. The design is in [docs/PRD-workflow.md](../../docs/PRD-workflow.md).

Requires Node 22.18 or later (it runs the TypeScript directly), git, and `glab` or `gh` signed in to the tracker.

```bash
npm install   # from the workflow folder, one level up
./bin/wf.ts --help
```

`./bin/wf.ts init` writes a starting `.claude/workflow.yaml` for the repository; see `--help` for the rest.

Every command prints JSON. Exit code 0 means the command ran, and `status` carries outcomes such as
`conflict` or `gate_failed`. Exit code 1 means it could not run, with `{ ok: false, error: { kind, message } }`.

## Run data

`wf` reads `.claude/workflow.yaml` and writes under `.claude/workflow-runs/<run-id>/<ticket>/`:
`ticket.json`, `ticket.md`, `gates.json` (gate records by tree hash), `gates/<gate>-<n>.log`, `setup.log`
and `teardown.log`. Worktrees go under `worktree.root`. Both folders should be gitignored; `wf check` warns if not.

`wf git reconcile` reads `state.json` in the run folder, which the mod writes.

## Tests

```bash
npm test
npm run typecheck
```

Tests build throwaway repositories in the system temp folder with git's global config and hooks switched
off, and use a fake tracker (`WF_FAKE_TRACKER=<file>`), so they never call GitLab or GitHub.
