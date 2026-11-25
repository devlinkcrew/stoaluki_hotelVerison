---
description: 変更をプッシュしてdevelopブランチへのPRを作成 (project)
allowed-tools: Bash(git:*), Bash(gh:*)
argument-hint: [branch-name] [PR-title]
---

# Push and Create Pull Request

## Context
- Current branch: !`git branch --show-current`
- Remote branches: !`git branch -r`
- Status: !`git status --short`
- Recent commits: !`git log --oneline -5`
- GitHub user: !`gh api user --jq '.login' 2>/dev/null || git config user.name | tr ' ' '-' | tr '[:upper:]' '[:lower:]'`

## Task

以下の手順でPRを作成してください：

### 1. ブランチの確認と作成

現在のブランチを確認し、以下のルールに従う：

- **main または develop ブランチにいる場合**:
  1. フィーチャーブランチを作成する必要がある
  2. GitHubユーザー名を取得: `gh api user --jq '.login'`
  3. ブランチ名の形式: `<type>/<description>-<github-username>`
     - `$ARGUMENTS` の最初の引数があればそれをベースに、なければ変更内容から生成
     - 例: `feature/add-search-takuyayamaguchi`, `fix/map-bug-takuyayamaguchi`
  4. `git checkout -b <branch-name>` でブランチを作成

- **既にフィーチャーブランチにいる場合**:
  - そのまま続行

### 2. 未コミットの変更確認

- 未コミットの変更があれば、適切なコミットメッセージ（日本語）でコミット
- コミットメッセージは動詞で始める（追加, 修正, 更新, 削除 等）

### 3. developブランチの存在確認

リモートに `origin/develop` が存在しない場合：
1. `git checkout main` で main に移動
2. `git checkout -b develop` で develop ブランチを作成
3. `git push -u origin develop` でリモートにプッシュ
4. 元のフィーチャーブランチに戻る: `git checkout <feature-branch>`

### 4. リモートにプッシュ

- `git push -u origin <current-branch>`

### 5. PRを作成

- ベースブランチ: `develop`
- ヘッドブランチ: 現在のフィーチャーブランチ
- タイトル: `$ARGUMENTS` の2番目以降の引数、または変更内容から推測（日本語）
- 本文: 変更内容のサマリーを日本語で記述

```bash
gh pr create --base develop --title "タイトル" --body "本文"
```

### 6. 結果を報告

- 作成したPR URLを表示
- 作成したブランチ名を報告

## ブランチ命名規則

```
<type>/<description>-<github-username>
```

| type | 用途 |
|------|------|
| `feature` | 新機能 |
| `fix` | バグ修正 |
| `refactor` | リファクタリング |
| `docs` | ドキュメント |

## 使用例

```
/push-pr feature/add-search 検索機能を追加
  → feature/add-search-takuyayamaguchi ブランチを作成

/push-pr fix/map-clustering マップのクラスタリングバグを修正
  → fix/map-clustering-takuyayamaguchi ブランチを作成

/push-pr
  → 変更内容からブランチ名を自動生成（ユーザー名付き）
```
