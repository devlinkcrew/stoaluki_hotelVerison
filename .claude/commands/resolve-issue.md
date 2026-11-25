---
description: GitHub Issue の内容を読み込んで作業ブランチを作成し、実装・テスト・PR作成まで自動実行 (project)
allowed-tools: Bash(git:*), Bash(gh:*), Bash(npm:*)
argument-hint: <issue-number>
---

# Resolve GitHub Issue

## Context
- Current branch: !`git branch --show-current`
- Remote branches: !`git branch -r`
- Status: !`git status --short`
- GitHub user: !`gh api user --jq '.login' 2>/dev/null || git config user.name | tr ' ' '-' | tr '[:upper:]' '[:lower:]'`

## Task

以下の手順で、指定された GitHub Issue の課題を解決してください：

### 1. Issue 情報の取得
引数 `$ARGUMENTS` に指定された Issue 番号（例: `119`）を取得します。
指定されていない場合はユーザーに Issue 番号を尋ねてください。

```bash
gh issue view <issue-number> --json number,title,body
```

### 2. 作業ブランチの作成
`develop` ブランチの最新状態を取得し、新しいフィーチャー／修正ブランチを作成します：

```bash
git checkout develop
git pull origin develop
git checkout -b <type>/issue-<number>-<description>-<github-user>
```
- `<type>`: `feature`（新機能・改善）または `fix`（バグ修正）
- `<github-user>`: GitHubユーザー名

### 3. 実装・修正
- `CLAUDE.md` のコーディング規約（Tailwindオレンジ基調、UI日本語、コンパクト設計等）に従ってコードを修正・作成してください。

### 4. 検証（Lint & Test）
必ず以下を実行し、エラーをすべて解決してください：
```bash
npm run lint
npm run test:run
```

### 5. コミット
- 日本語で、動詞から始まるメッセージでコミットしてください（追加, 修正, 更新, 削除 など）。

### 6. リモートへプッシュ & PR作成
```bash
git push -u origin <current-branch>
gh pr create --base develop --title "<PRタイトル>" --body "Closes #<number>`n`n## 概要`n...`n`n## 変更内容`n..."
```

### 7. Issue へのコメントと完了報告
作成した PR の URL を添えて報告してください。
