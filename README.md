# claude-workflow-plugin

A Claude Code plugin that runs a batch of GitLab or GitHub tickets through the stages defined in a
project's `.claude/workflow.yaml`, each ticket in its own branch and worktree, and merges each one into the
session's branch once its gates pass. Nothing is pushed.

## Install

```
claude plugin install workflow --marketplace markdlabrecque/claude-workflow-plugin
```

Requires Node 22.18 or later, and `glab` or `gh` signed in to the project's tracker.

## Use

```
/workflow init          # write .claude/workflow.yaml from what the repository holds
/workflow check
/workflow run 12 15 19
/workflow start
```

Details are in [workflow/README.md](workflow/README.md), and the design is in [docs/PRD-workflow.md](docs/PRD-workflow.md).
