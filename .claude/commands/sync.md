---
description: developブランチの最新を取得して現在のブランチをリベース
allowed-tools: Bash(git:*)
---

# Sync with develop branch

## Context
- Current branch: !`git branch --show-current`
- Status: !`git status --short`

## Task

以下の手順でdevelopブランチと同期してください：

1. **未コミットの変更確認**
   - 未コミットの変更がある場合は警告を表示し、先にコミットまたはstashするよう促す

2. **developブランチを取得**
   - `git fetch origin develop`

3. **リベース実行**
   - `git rebase origin/develop`

4. **結果を報告**
   - 成功した場合: 同期完了を報告
   - コンフリクトがある場合: コンフリクトファイルを一覧表示し、解決方法を案内
