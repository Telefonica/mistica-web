# Repository rulesets

GitHub keeps rulesets in the repository settings, not in git. The files in this folder are a reviewed copy of
those settings. A change here does not apply by itself: an admin applies it after the merge.

## default-branch-protection

Protects `master`. Only the `mistica-maintainers` team and repository admins can merge into it.

- `update`: blocks every update of `master` for users without bypass permission. Users with write permission
  can still push their own branches, open pull requests and review them, but they cannot merge them.
- `bypass_actors`:
  - `RepositoryRole` 5 (Admin), mode `always`.
  - `Team` 18216014 (`mistica-maintainers`), mode `pull_request`: the team bypasses the rules only through a
    pull request, so a direct push to `master` stays blocked for them too.

## Apply a change

```sh
gh api --method PUT repos/Telefonica/mistica-web/rulesets/15508273 \
  --input .github/rulesets/default-branch-protection.json
```

Export the live ruleset to compare it with this copy:

```sh
gh api repos/Telefonica/mistica-web/rulesets/15508273 \
  --jq '{name, target, enforcement, conditions, bypass_actors, rules}'
```
