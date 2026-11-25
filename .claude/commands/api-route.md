---
description: Next.js App Router用のAPIルートを作成
argument-hint: [route-path]
---

# Create API Route

## Project Patterns

このプロジェクトのAPIルートは以下のパターンに従います：

### Supabaseクライアント
- **ユーザー操作**: `createClient()` from `@/lib/supabase/server`
- **管理者操作（RLSバイパス）**: `createServiceClient()` from `@/lib/supabase/server`

### 認証
- 必要に応じて `supabase.auth.getUser()` で認証チェック
- 管理者チェックは `profiles.role === 'admin'` で確認

### レスポンス形式
```typescript
// 成功
return Response.json({ data: result });

// エラー
return Response.json({ error: "メッセージ" }, { status: 400 });
```

## Task

`$ARGUMENTS` のパスにAPIルートを作成してください：

1. **ファイル作成**
   - パス: `src/app/api/<route-path>/route.ts`
   - 必要なHTTPメソッドをエクスポート（GET, POST, PUT, DELETE等）

2. **認証チェック**
   - 必要に応じて認証・認可チェックを追加

3. **エラーハンドリング**
   - try-catchで適切にエラーを処理
