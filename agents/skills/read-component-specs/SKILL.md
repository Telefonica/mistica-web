---
name: read-component-specs
description: Proactively load and consolidate specifications when discussing mistica-web components
applyTo: 'src/**/*.tsx,src/**/*.css.ts,playroom/**'
globs: src/**/*.tsx,src/**/*.css.ts,playroom/**
alwaysApply: false
---

# read-component-specs

**Proactively invoke this skill whenever a component is being discussed or modified.**

Load component specifications in order of precedence:

1. **The user's prompt** — any other source or decision that the user gives for the task (a link, a file, a
   note); it overrides the sources below
2. **GitHub issue ticket** — requirements, scope, and context
3. **Figma design** — the design file, usually linked from the issue. For measurements, trust the
   dimension-annotated images ("cotas", or images under "anatomy" with red labels measuring things), not the
   raw values a Figma MCP tool reports (see [Figma MCP usage](#figma-mcp-usage))

## When to Use (Auto-trigger)

Automatically load this skill when:

- User starts working on a component (new or existing)
- User describes changes to a component
- User asks about component behavior/API
- Component is mentioned in the context of a task
- Before making any component modifications

## Workflow: Auto-load and Fetch

When component work is detected:

1. **Check for a saved spec** — Prefer Claude Code memory when it is available; otherwise read
   `.specs/{topic}/spec.md` from the working tree.

   - ✅ If found in either place → Load and reference existing specs
   - ❌ If neither has it → Proceed to fetch

2. **Ask for specifications** if missing:

   - "Which component are you working on?"
   - "What's the GitHub issue number? (e.g., #1592)"
   - "What's the Figma link?" — only if the issue has none
   - Or provide component name directly

3. **Auto-fetch:**

   - `gh issue view {issue} --json body --jq '.body'` → extract requirements and resource links, such as the
     Figma link
   - Figma design → read the frames that the issue or the prompt links (see
     [Figma MCP usage](#figma-mcp-usage))
   - Any other source that the prompt gives → read it

4. **Extract and consolidate** key sections:

   - Issue requirements and context
   - Anatomy/structure
   - Behaviour specifications
   - Token usage (default, brand, alternative, negative, media variants)
   - Design decisions and edge cases
   - Figma design link

5. **Present consolidated summary** with precedence notes:

   - Highlight conflicts between sources (see [Specification Precedence](#specification-precedence))
   - Link to every source
   - Extract actionable requirements

6. **Save the spec** — When Claude Code memory is available, save it there as the primary store. Always also
   write `.specs/{topic}/spec.md` in the working tree, so tools without memory keep a usable fallback:
   - GitHub Issue link
   - Figma Design link
   - Links to other sources from the prompt, if any
   - Key requirements
   - Design decisions
   - Development notes

## Where the spec is stored

This follows the repo-wide rule for AI-derived local context in [AGENTS.md](../../../AGENTS.md): prefer the
tool's own memory when available, and always also write a git-ignored file so a tool without memory keeps a
fallback. For this skill the two stores are:

1. **Claude Code memory** (primary, when available) — Claude recalls it automatically in future sessions. See
   [Claude Code memory](#claude-code-memory) below.
2. **`.specs/{topic}/spec.md`** (fallback, always written) — a local file for tools without memory (GitHub
   Copilot, Cursor, …). The path is repo-relative, so any assistant reads and writes it with a normal file
   operation.

The canonical sources stay the GitHub issue, Figma, and any source that the user gives; both stores only cache
the consolidation on your machine.

### Folder layout

`.specs/` holds one folder for each topic. A topic is a component or any other piece of work (a proposal, a
research, a tech spec). Never put a file directly in `.specs/`.

```
.specs/
├── table-1804/
│   ├── spec.md              ← the consolidated spec, read it first
│   ├── figma-extract.md     ← working files, named by their kind
│   ├── proposal-row-background.md
│   └── cases/               ← code that belongs to the topic
└── password-field/
    └── spec.md
```

1. Name the folder `{topic}-{issue}` when a GitHub issue exists (for example `table-1804`), otherwise
   `{topic}`. Use kebab case.
2. `spec.md` is the entry point. Read it first, and keep it short: requirements, decisions, and links.
3. Put every working file (Figma extract, proposal, research, review comment, handoff, code cases) in the
   same folder. Name it by its kind first (`proposal-…`, `research-…`, `comment-…`), and do not repeat the
   topic name in the file name.
4. `spec.md` lists every other file in the folder with one line on what it holds. Update the list when you
   add a file.
5. Links between files of the same topic are relative to the folder (`cases.md`, `cases/proposal.tsx`).

## Spec File Format

```markdown
---
name: component-{name}
description: Specifications and context for {component-name}
metadata:
  type: project
---

**GitHub Issue**: [#{issue}](url) **Figma**: [Design](url) **Other sources**: [{source}](url)

## Requirements

[From the issue and the prompt]

## Anatomy

[Key structure]

## Behaviour

[Key behaviours]

## Tokens

[Token usage by variant]

## Design decisions

[Conflicts resolved, precedence notes]

## Notes

[Blockers, learnings, next steps]

## Files in this folder

- `{file}`: [one line on what it holds]
```

## Specification Precedence

If conflicts exist between sources:

1. **The user's prompt** takes precedence (a decision for this task)
2. **GitHub issue** provides the requirements and the scope
3. **Figma design** provides the visual design and the measurements

Always note conflicts when found.

## Figma MCP usage

Figma is the only design source, so read it for every component. Each call has a real cost: read the frames
that the issue or the prompt links first, and fetch more only when a question stays open.

For **measurements**, do not trust the raw values that a Figma MCP tool returns (`get_design_context`,
`get_metadata`). The design team can set a final measurement that differs from the raw Figma layout. Use the
dimension-annotated images ("cotas") in the spec or design file instead.

## Saving the spec

After consolidating specifications, save the key details so they persist across development sessions and
across tools. Prefer Claude Code memory when available (see [Claude Code memory](#claude-code-memory)), and
always also write `.specs/{topic}/spec.md` using the format in [Spec File Format](#spec-file-format)
above. The directory is git-ignored, so the cache stays local and is never committed.

### Claude Code memory

When Claude Code is in use, save the spec to its private per-project memory
(`~/.claude/projects/<project>/memory/component-{name}.md`). Claude recalls it automatically in later
sessions, so it is the primary store. Other tools cannot read this memory, which is why the
`.specs/{topic}/spec.md` fallback must be written as well.

## Using with a subagent

For comprehensive specification gathering and analysis, use a general-purpose subagent:

```
/Agent
description: Consolidate component specifications
prompt: Use the read-component-specs skill to gather specifications for [component-name] (issue #[issue-number]). Fetch from the GitHub issue, the Figma design, and any other source given in the prompt. Provide a consolidated summary and highlight any conflicts or inconsistencies.
```

The subagent will fetch all three sources and synthesize them into an organized document.

## Example: Sidenav component

- **Issue**: https://github.com/Telefonica/mistica-web/issues/1592
- **Figma design**: https://www.figma.com/design/4woEBHpukbLVkmk9UJTGUD/%F0%9F%94%B8-Sidenav-Specs?m=dev
