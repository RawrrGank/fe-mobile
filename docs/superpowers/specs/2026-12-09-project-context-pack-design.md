# Project Context Pack Design

## Intent

Give AI assistants a reliable, reusable understanding of the Wondr Merchant mobile app when work moves between chats or platforms. The repository is the source of truth; assistants must distinguish verified behavior from assumptions and read the relevant detail before making changes.

## Goals

- Explain the app's purpose, core merchant flows, architecture, data boundaries, and current development state in one portable context document.
- Make that document discoverable from the repository's AI instruction entry points without duplicating its content.
- Keep project knowledge maintainable alongside code and usable by assistants with repository access or by attaching the context document manually.

## Non-goals and anti-goals

- Do not add an in-app AI feature, a memory backend, vector database, MCP server, or external indexing service.
- Do not copy API specifications or general Expo instructions into multiple documents; link to the existing sources.
- Do not claim that context is automatically shared with platforms that cannot access the repository or its files.
- Do not record secrets, credentials, or personal merchant data in project context.

## Constraints

- The project is an Expo 58 / React Native 0.88 app using Expo Router, Zustand stores, services, and mock implementations.
- Existing `AGENTS.md` has important Expo and repository-specific implementation rules and must be preserved.
- Existing API documents under `docs/` remain authoritative for endpoint contracts.
- The worktree already contains unrelated user changes; implementation must leave them untouched.

## Approaches

1. **Portable repository context pack — selected.** Keep one canonical project context document in the repo and use short assistant-specific entry points that link to it. This is low-maintenance, inspectable, and portable; platforms without repo access still require the file to be provided.
2. **Centralized memory/RAG service.** Index the repository for automatic retrieval across assistants. This offers more automation but adds hosting, integrations, access-control, and data-governance costs that are not justified before the project knowledge itself is documented.

## Proposed design

- Add a canonical `docs/project-context.md` covering app purpose, verified user flows, source layout, state/service/API boundaries, mock-vs-real behavior, useful commands, known gaps, and instructions for keeping the context current.
- Add concise pointers from existing `AGENTS.md` and the root README, retaining their current content and responsibilities.
- Add thin provider-specific instruction files only for platforms whose discovery convention requires them; each points to the canonical document rather than maintaining a second copy.
- Derive every project-specific claim from the repository. Mark unknown or in-progress behavior explicitly and link to source files for details.

## Open to the builder

Choose the smallest set of assistant entry-point files that provides useful coverage without duplicating instructions. Validate the final docs against the current source tree and ensure pre-existing worktree changes are not altered.
