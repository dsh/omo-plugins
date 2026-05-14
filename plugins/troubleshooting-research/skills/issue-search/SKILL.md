---
name: issue-search
description: Use when debugging — search GitHub issues, PRs, discussions, and forums for similar problems. Triggers on any error, unexpected behavior, or unresolved debugging situation.
---

# Issue Search — Troubleshooting Research

When debugging or investigating an issue, ALWAYS dispatch `librarian` to search for similar problems before attempting a fix.

## Librarian Dispatch Template

```
Search GitHub issues, pull requests, and discussions for: [error message / behavior description].
Include CLOSED issues (often contain the fix).
Also search Stack Overflow, relevant forums, and project-specific discussion boards.

For each result, return:
- URL and status (open/closed/merged)
- Root cause (if identified)
- Fix or workaround (if available)
- Relevance score (how closely it matches our issue)
```

## When to Trigger

Any time you encounter:
- An error message you haven't seen before
- Unexpected behavior that doesn't match documentation
- You're stuck after 2+ attempts at a fix
- A dependency behaves differently than expected

## Search Targets by Hosting

| Platform | Where to Search |
|----------|----------------|
| GitHub-hosted | Issues, PRs, Discussions, Stack Overflow |
| GitLab-hosted | Issues, Merge Requests, Stack Overflow |
| Self-hosted (Gitea) | Issues, PRs, plus upstream GitHub/GitLab repos |
| npm packages | GitHub issues for the package, Stack Overflow |
| Python packages | PyPI issue tracker, GitHub issues, Stack Overflow |
| Go modules | GitHub issues, golang.org/x, Stack Overflow |

## Result Format

Return results structured as:

```
## Search: [query]

### Result 1: [title]
- **URL**: [url] [open|closed|merged]
- **Root cause**: [if identified]
- **Fix/workaround**: [if available]
- **Relevance**: [high|medium|low] — [why]
```

## Important

- Closed issues often contain the actual fix — always include them
- Search with multiple queries (exact error message, simplified description, package name + behavior)
- Check for PRs that fixed the issue — the code change is often more useful than the issue description
