# GEMINI.md

This file provides guidance to Google Gemini (Gemini CLI / Google GitHub Actions) when working with code in this repository.

## Project Reference
See @CLAUDE.md for full architectural details, tech stack, and coding standards.

## Core Rules

1. **Tech Stack**:
   - Next.js 16 (App Router), React 19, TypeScript
   - Tailwind CSS 4 (Theme in `globals.css`, orange `#ff751f` base, no black border)
   - Supabase (PostgreSQL + Auth + RLS)
   - Maps: `react-google-maps` (vis.gl)

2. **Git Workflow**:
   - Base branch: `develop`
   - Feature branch format: `<type>/issue-<number>-<description>`
   - Commit messages: Japanese, starting with a verb (追加, 修正, 更新, 削除 など)
   - Pull Request: Base is always `develop` branch. Include `Closes #<issue_number>` in PR description.

3. **Testing & Quality Checks**:
   - Run `npm run lint` and `npm run test:run` before creating a PR.
   - All tests and linter checks must pass.
