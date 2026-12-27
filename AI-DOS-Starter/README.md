# AI-DOS Starter

A reusable, repository-level AI development workflow for VS Code and GitHub Copilot.

## What is included
- Repository-wide Copilot instructions.
- Path-specific guidance for code, tests, and database files.
- Eight reusable Copilot prompt files.
- Project documentation templates.
- Task, bug, and decision templates.
- VS Code prompt-file setting.

## Installation
1. Back up or commit your current project before adding files.
2. Copy the `.github`, `docs`, `templates`, and `.vscode` folders into the root of your project.
3. If these folders already exist, merge carefully. Do not overwrite existing instructions or settings without reviewing them.
4. Complete `docs/PROJECT_BRIEF.md`, `docs/ARCHITECTURE.md`, and `docs/BUSINESS_RULES.md` with confirmed facts.
5. Open the project root in VS Code.
6. Open Copilot Chat and check that repository instructions are included in the response references.
7. Use a prompt file from the prompt picker or type its slash-command name in Copilot Chat.

## Suggested first session
1. Run `/01-analyse-project`.
2. Review its findings. Correct any assumptions.
3. Update the project documents.
4. Add known rules to `docs/BUSINESS_RULES.md`.
5. Add important decisions to `docs/PROJECT_DECISIONS.md`.
6. Add the next small task to `docs/TASKS.md`.
7. Run `/02-plan-task`.
8. Review and approve the plan.
9. Run `/03-implement-task`.
10. Run `/04-review-code` and `/05-test-feature`.
11. Update task status and the changelog.

## Important
Instructions guide the AI. They do not guarantee compliance. Always inspect changes, run tests, and review the diff. Use Git commits as recovery points.

Do not place passwords, API keys, production data, or real customer records in prompts or project documentation.
