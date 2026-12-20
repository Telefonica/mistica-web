---
name: write-pr-description
description: Write or edit the title and the description of a mistica-web pull request (gh pr create, gh pr edit), so a reviewer understands it in less than one minute
alwaysApply: false
---

# write-pr-description

Use this skill before every `gh pr create` or `gh pr edit --body`. A reviewer reads an example faster than a
wall of text.

## Who reads it

Real people read the body, not a tool. Write for them:

- **They have little time.** A long body gets skipped. If the reviewer must scroll, the body is too long.
- **They need context first.** Tell them the problem or the situation, then the change. A reader who knows
  why can follow what.
- **They learn from examples.** A commented snippet, a Playroom link or a screenshot explains more than a
  paragraph.
- **Most of them are not native English speakers.** Use plain English: short sentences, common words, one
  idea per sentence. No idioms, no slang, no clever wording.

## Before you write

- Read the current body with `gh pr view <number> --json title,body`. Keep what is still true.
- Only squash merges exist: the squash commit message is the PR title plus the PR body. The body goes into
  the history of the base branch, so it must be true and short.
- Confirm with the user before you edit a PR: the team sees the change.

## The title

`<type>(<Component>): <imperative subject>`. Types: `feat`, `fix`, `chore`, `revert`. The scope is the
component name, or `Chore` for internal changes. See `CONTRIBUTING.md`.

## The body

1. **Context, one or two sentences:** the problem or the situation before this PR. Skip it only when the
   title already says it.
2. **One sentence:** what changes for the code that uses the component.
3. **One usage example, 5 to 10 lines,** that shows the new API in context. Add a Playroom link or a
   screenshot when the change is visual.
   - Show the shape of each new prop: a real value or a comment, never a bare variable.
     Write `sort={{column: 1, direction: 'ascending'}} // or null`, not `sort={sort}`.
   - If a value comes from state, show its initial value: `React.useState<TableSort | null>({...})`.
   - Show behaviour with comments: what a callback receives, what the next interaction does.
     `onSortChange={setSort} // next press: {column: 1, direction: 'descending'}, then null`
   - The example must be correct: indexes, prop names and types match the code of the PR.
4. **Bullets only when necessary:** a breaking change, a migration step, or a decision that the reviewer must
   know. Do not list every prop: the diff, the tests and the stories show them.
5. **`Backward compatible.`** when it is true. For a major change, add a `BREAKING CHANGE:` footer
   (the `!` shorthand does not work).
6. **The last line:** `Ref: #<issue>`.

Shared context (a stack of PRs, the plan, the reasons, a diagram) goes into a collapsed `<details>` block
above the "This PR" section, and it is the same in every PR of the stack. Move the 👉 marker to the current
step.

## Example

````markdown
<details>
<summary><b>About the stack</b></summary>

...the stack table, the merge order, the shared rules...

</details>

## This PR: header sorting controls

Today a product that wants sortable columns must build its own header buttons.

Now a column can be sortable. The Table shows the sort, and the product orders `content`.

```tsx
// ascending by default
const [sort, setSort] = React.useState<TableSort | null>({column: 1, direction: 'ascending'});

<Table
  heading={['Name', {title: 'Date', sortable: true}]}
  sort={sort}
  onSortChange={setSort} // next press: {column: 1, direction: 'descending'}, then null
  content={rowsSortedByTheProduct}
/>
```

Backward compatible.

Ref: #1804
````

## After you write

- Add the `AI` label when an AI agent wrote the code.
- Add the `@Telefonica/mistica-web-reviewers` team as reviewer.
- Read the body back with `gh pr view` and check that no text from an old plan is left.
- Read it once more as a busy, non native reader. Remove each sentence that they can skip without loss.
  Make each long or complex sentence shorter.
