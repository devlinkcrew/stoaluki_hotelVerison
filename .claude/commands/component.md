---
description: プロジェクトのスタイルに沿った新規コンポーネントを作成
argument-hint: [component-name] [directory]
---

# Create New Component

## Project Style Guidelines

このプロジェクトのコンポーネントは以下のルールに従います：

### 技術スタック
- TypeScript + React 19
- Tailwind CSS 4
- Next.js 16 App Router

### UIテーマ
- **カラー**: オレンジ/白基調
- **ボーダー**: `border-orange-200` を優先（黒枠線は使用しない）
- **グラデーション**: `from-orange-500 to-amber-500`
- **ボタン**: 白背景 + オレンジテキスト or オレンジ背景 + 白テキスト
- **影**: `shadow-lg shadow-orange-500/30`

### ファイル構成
- クライアントコンポーネント: `"use client"` ディレクティブを追加
- サーバーコンポーネント: ディレクティブなし（デフォルト）

## Task

`$ARGUMENTS` に基づいてコンポーネントを作成してください：

1. **ファイル作成**
   - コンポーネント名: PascalCase
   - ファイル名: kebab-case.tsx

2. **スタイルの適用**
   - 上記のUIテーマに沿ったスタイリング
   - Tailwind CSSクラスを使用

3. **型定義**
   - Propsの型を明示的に定義
