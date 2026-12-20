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
2. **Pending decisions in `.specs/{topic}/spec.md`** — decisions that the developer agreed (with the designer,
   in a review, …) and that the sources below do not show yet (see [Pending decisions](#pending-decisions))
3. **GitHub issue ticket** — requirements, scope, and context
4. **Figma design** — the design file, usually linked from the issue. For measurements, trust the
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

1. **Check for a saved spec** — Read `.specs/{topic}/spec.md` from the working tree, even when a memory entry
   already summarises the topic: the summary can be stale.

   - ✅ If found → Load it, then do a scoped fetch (see [Scoped fetch](#scoped-fetch)): the sources can hold
     newer changes, or now show a pending decision
   - ❌ If not found → Proceed to fetch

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
   - List the pending decisions that a source now shows, and the ones that a source now contradicts
   - Link to every source
   - Extract actionable requirements

6. **Save the spec** — Write `.specs/{topic}/spec.md` in the working tree (see
   [Where the spec is stored](#where-the-spec-is-stored)):

   - GitHub Issue link
   - Figma Design link
   - Links to other sources from the prompt, if any
   - The date of this check, as `Last checked`
   - Key requirements
   - Design decisions, including the agreements that the user told you about (see
     [Pending decisions](#pending-decisions))
   - Development notes

   Then update the memory index of your tool, if it has one.

## Where the spec is stored

The spec lives in one place: `.specs/{topic}/spec.md`. The path is repo-relative, so every assistant (Claude
Code, Codex, OpenCode, Cursor, GitHub Copilot, …) reads and writes it with a normal file operation. People
switch between tools during the same task, so a spec that only one tool can read is lost to the others.

If your tool has a memory that loads automatically, use it as an index to the spec, never as a second copy:

1. **Write order** — update `spec.md` first, then the memory. Never write a change only to the memory.
2. **Content** — the memory holds the topic, the status, the two or three decisions that change how you work,
   and the path to `spec.md`. Keep the full spec, measurements, and token tables out of it: they drift.
3. **Conflicts** — if the memory and `spec.md` disagree, `spec.md` wins. Fix the memory.
4. **New facts** — a fact about the component goes into `spec.md`, so other tools see it. The memory keeps
   only facts about how a person or a tool works, which do not belong in the spec.

`spec.md` is the developer's latest record of the topic, not a cache. It consolidates the GitHub issue, Figma,
and every other source, and it also holds the decisions that those sources do not show yet. Keep `.specs/` out
of git: add it to `.git/info/exclude` (or your global gitignore) if it is not ignored yet.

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
3. Put every working file (Figma extract, proposal, research, review comment, handoff, code cases) in the same
   folder. Name it by its kind first (`proposal-…`, `research-…`, `comment-…`), and do not repeat the topic
   name in the file name.
4. `spec.md` lists every other file in the folder with one line on what it holds. Update the list when you add
   a file.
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

**Last checked**: {date}

## Requirements

[From the issue and the prompt]

## Anatomy

[Key structure]

## Behaviour

[Key behaviours]

## Tokens

[Token usage by variant]

## Design decisions

[Open decisions only. One line per decision: date, who agreed it, state, decision, reason]

- 2026-12-18, agreed with the designer, pending in Figma: the gap of the filter trigger is 8px, not 12px.

## Notes

[Blockers, learnings, next steps]

## Files in this folder

- `{file}`: [one line on what it holds]

## Resolved decisions

[Decisions that their source now shows. Keep the line, add the date of the check]

- 2026-12-10, agreed in the PR review, in the issue since 2026-12-12: the triggers are disabled with the
  header controls.
```

## Specification Precedence

If conflicts exist between sources:

1. **The user's prompt** takes precedence (a decision for this task)
2. **Pending decisions in `spec.md`** override the sources that they name
3. **GitHub issue** provides the requirements and the scope
4. **Figma design** provides the visual design and the measurements

Always note conflicts when found.

### Pending decisions

The developer often agrees a change before anyone updates the source: the designer updates Figma a day or two
later, the issue or a gist gets edited later, often together with other changes. So no source is always the
newest. A decision in `spec.md` is ahead of its source for a short time, and the source is ahead for
everything else.

Each decision in `spec.md` therefore has a state, `pending in {source}` or `in {source}`, where `{source}` is
Figma, the issue, a gist, a document, or several of them.

1. **Record an agreement** — if the user tells you about an agreement that a source does not show yet ("the
   designer and I agreed 8px"), write it to `spec.md` as `pending in {source}`, with the date and who agreed
   it. Ask which source must catch up if the user does not say. Without this step, no decision is pending.
2. **Pending decision** — follow `spec.md` for that point, even if the source does not show it yet.
3. **Everything else** — when you read a source again, take its newer changes; `spec.md` does not freeze them.
4. **The source caught up** — if the source now shows a pending decision, move the line to "Resolved
   decisions" as `in {source} since {date}`. This keeps "Design decisions" short.
5. **The source contradicts it** — if the source shows something different from a pending decision, ask the
   user. The other person may have changed their mind, or the update may be unfinished. Never choose alone.
6. **New changes in a source** — add them to `spec.md`, with the date.

### Scoped fetch

Each Figma call has a real cost (see [Figma MCP usage](#figma-mcp-usage)), so a session with a saved spec does
not read every source again:

1. **Always** — read the issue: it is cheap. Compare its `updatedAt`
   (`gh issue view {issue} --json updatedAt`) with `Last checked`.
2. **Always** — read the sources and the Figma frames that a pending decision names, to apply rules 4 and 5.
3. **Full read** — read all of Figma and every other source only if the user asks, or if the issue changed
   after `Last checked`.
4. After the fetch, update `Last checked`. If you did not do a full read, say so in the summary.

## Figma MCP usage

Figma is the only design source, so read it for every component. Each call has a real cost: read the frames
that the issue or the prompt links first, and fetch more only when a question stays open.

For **measurements**, do not trust the raw values that a Figma MCP tool returns (`get_design_context`,
`get_metadata`). The design team can set a final measurement that differs from the raw Figma layout. Use the
dimension-annotated images ("cotas") in the spec or design file instead.

## Saving the spec

After consolidating specifications, write `.specs/{topic}/spec.md` using the format in
[Spec File Format](#spec-file-format) above, so the details persist across sessions and across tools. Never
commit the folder.

## Using with a subagent

If your tool can start a subagent, give it the gathering work, so the fetched issue and Figma output stay out
of the main context. Prompt:

```
Use the read-component-specs skill to gather specifications for [component-name] (issue #[issue-number]).
Fetch from the GitHub issue, the Figma design, and any other source given in the prompt. Provide a
consolidated summary and highlight any conflicts or inconsistencies.
```

## Example: Sidenav component

- **Issue**: https://github.com/Telefonica/mistica-web/issues/1592
- **Figma design**: https://www.figma.com/design/4woEBHpukbLVkmk9UJTGUD/%F0%9F%94%B8-Sidenav-Specs?m=dev
