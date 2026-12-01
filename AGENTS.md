# FLAMINGOAPP 3 — AGENTS.md

## 1. Project Overview

FlamingoApp is a music analytics website built with HTML, CSS, JavaScript and JSON datasets.

This project is independent of Flamingo DJ React.

Do not modify Flamingo DJ as part of this project.

## 2. Local Workspace

Primary development directory:

`C:\Users\fbrav\Desktop\__DB_FILES\___flamingoapp3`

GitHub repository:

https://github.com/flamingoapp-music/flamingoapp3

The primary local workspace is the authoritative development directory.

Do not create alternative clones, temporary publishing repositories or Git worktrees without explicit authorization.

## 3. MASTER Pipeline Integration

The external Python pipeline is located at:

`C:\Users\fbrav\Desktop\__DB_FILES\_FLAMINGO - MASTER`

Main orchestrator:

`MASTER_EXTRACT_MASTER.py`

Master database:

`MASTER_CLEAN.db`

The MASTER pipeline is responsible for music data extraction, cleaning, canonical resolution, metadata enrichment, artist relationships, JSON exports and ranking calculations.

Codex is primarily responsible for frontend development.

## 4. Protected Data Directories

The following directories are managed by the MASTER pipeline:

- DATABASES/ALL_JSON/
- DATABASES/TOP_SONGS/
- DATABASES/TOP_ARTISTS/

Rules:

- Do not overwrite generated datasets without authorization.
- Do not delete JSON files.
- Do not modify SongID or ArtistID identifiers.
- Do not change JSON schemas without compatibility analysis.
- Do not modify SQLite databases.
- Do not execute Spotify API requests unnecessarily.
- Do not run the MASTER pipeline without authorization.
- Preserve compatibility between frontend code and generated datasets.
- Detect filename collisions involving uppercase and lowercase names, particularly YT_ and yt_ files.

## 5. Git Rules

- Keep the primary workspace on the main branch.
- Never leave the repository in detached HEAD.
- Do not initiate automatic rebases.
- Do not execute git pull without authorization.
- Do not execute git reset --hard.
- Do not execute git clean -fd.
- Never force push.
- Never delete existing stashes without authorization.
- Preserve all local modifications and untracked files.
- Do not automatically stage frontend changes.
- Do not commit or push without explicit authorization.
- Stop and report any Git conflicts.
- Do not perform concurrent Git operations while the MASTER pipeline is running.

## 6. MASTER Publishing Compatibility

MASTER_EXTRACT_MASTER.py publishes generated JSON files from the three protected data directories.

Frontend changes must be managed separately from generated-data commits.

Do not leave unrelated frontend files staged in the Git index.

Do not automatically resolve JSON conflicts by choosing ours or theirs.

If local and remote branches have diverged, report the differences and request authorization before integrating them.

## 7. Mandatory Pre-Task Validation

Before editing files, execute:

- git rev-parse --show-toplevel
- git branch --show-current
- git status --short --branch
- git diff --name-only --diff-filter=U

Verify that:

- The workspace is the correct FlamingoApp directory.
- The current branch is main.
- No rebase, merge or cherry-pick is in progress.
- No unresolved conflicts exist.
- Existing user modifications are preserved.

If any validation fails, stop before modifying project files.

## 8. Mandatory Post-Task Validation

After completing a task:

- Verify the current Git branch.
- Verify the working tree status.
- Confirm no unfinished Git operations exist.
- Report modified and newly created files.
- Report any changes to generated datasets.
- Perform relevant frontend validation.
- Leave modifications available locally for user review.

## 9. Development Priorities

- Improve frontend performance.
- Reduce redundant JSON requests.
- Improve mobile responsiveness.
- Preserve music metadata accuracy.
- Maintain compatibility with Spotify, Apple Music, YouTube and Billboard.
- Preserve Weekly, Monthly and General rankings.
- Improve artist and song identification.
- Avoid unnecessary framework migrations.
- Maintain compatibility with GitHub Pages.

## 10. Publishing Policy

The user controls when changes are published.

Codex must not automatically publish frontend changes.

The MASTER pipeline must publish only its authorized generated datasets.

Any change to the publishing architecture requires explicit user approval.