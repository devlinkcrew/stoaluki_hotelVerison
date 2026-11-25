---
description: 新しいSupabaseマイグレーションファイルを作成
argument-hint: [migration-name]
---

# Create Supabase Migration

## Context
- Existing migrations: !`ls -la supabase/migrations/`

## Task

`$ARGUMENTS` の内容に基づいてマイグレーションファイルを作成してください：

1. **ファイル名の生成**
   - 形式: `YYYYMMDDHHMMSS_<migration-name>.sql`
   - 現在時刻をUTCで使用

2. **マイグレーションファイルの作成**
   - `supabase/migrations/` に新しいファイルを作成
   - 既存のマイグレーションファイルのスタイルを参考にする

3. **SQLの記述**
   - テーブル作成、カラム追加、インデックス作成などを適切に記述
   - 必要に応じてRLSポリシーも追加

4. **結果を報告**
   - 作成したファイルのパスと内容のサマリーを表示
