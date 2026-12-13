# Claude Code subagents and skills (notes)
Sources: https://code.claude.com/docs/en/sub-agents · https://code.claude.com/docs/en/skills

- Project subagents live in `.claude/agents/<name>.md`: YAML frontmatter (`name`, `description` required; `tools`, `model`, `skills`, `color` optional) and then the system prompt.
- `model` can be `opus`, `sonnet`, `haiku`, a full model ID, or `inherit`.
- `skills:` preloads skills into the subagent's context.
- Invoke with natural language ("use the qa-tester subagent…") or `@agent-qa-tester`.
- Skills live in `.claude/skills/<name>/SKILL.md`; `description` says when to use it, and `disable-model-invocation: true` makes it manual-only (`/name`).
