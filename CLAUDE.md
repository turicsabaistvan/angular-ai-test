# Project Instructions for Claude Code

You are working on a production Angular (TypeScript) application with automated tests and Terraform infrastructure.

## Mandatory Workflow
- Follow `.claude/skills/angular-frontend.md` for all frontend, state/service, and API work.
- Follow `.claude/skills/testing-quality-gates.md` for all unit and E2E tests.
- Never hardcode secrets or edit `.env` files.
- Before concluding any task, `npm run lint`, `npx tsc --noEmit`, and `npm test` must all succeed.
