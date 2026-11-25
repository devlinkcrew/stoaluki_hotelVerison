# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Storewalk (すとあるき)** - A curated restaurant discovery app featuring monthly themed collections displayed on an interactive map. Admins curate restaurants, the system enriches data via Google Places API, and Gemini AI generates descriptions.

## Commands

```bash
npm install      # Install dependencies
npm run dev      # Start development server (http://localhost:3000)
npm run build    # Production build
npm run start    # Run production server
npm run lint     # ESLint check
npm run test     # Vitest watch mode
npm run test:run # Vitest single run

# Run a single test file
npx vitest run src/lib/__tests__/import-restaurants.test.ts

# Database types (regenerate after schema changes)
npx supabase gen types typescript --local > src/types/database.ts
```

## Architecture

### Tech Stack
- **Framework**: Next.js 16 (App Router), React 19 with React Compiler, TypeScript
- **Database**: Supabase (PostgreSQL + Auth + RLS)
- **Maps**: @vis.gl/react-google-maps with AdvancedMarker
- **Styling**: Tailwind CSS 4 (custom theme via `@theme inline` in `globals.css`, no `tailwind.config` file)
- **Data Fetching**: SWR for client, Server Components for initial load
- **Hosting**: Vercel (自動デプロイ)
- **Path Alias**: `@/*` → `./src/*`
- **Tests**: Vitest + Testing Library (jsdom environment, `@testing-library/jest-dom` matchers via `vitest.setup.ts`)

### Deployment

**本番URL**: https://sutoaruki.vercel.app

| トリガー | デプロイ |
|----------|----------|
| `main` へのマージ | 本番環境に自動デプロイ |
| 他のブランチへのプッシュ | プレビュー環境に自動デプロイ |

GitHubと連携済み。PRを作成すると自動でプレビューURLが生成されます。

**リリース運用**:
1. featureブランチ → developへPR・マージ
2. develop → mainの常時オープンPRでプレビューURLを確認（developへの直接プッシュでもプレビューは更新される）
3. 本番反映したいタイミングでdevelop → mainのPRをマージ
4. マージ後、差分が生まれたら新しいdevelop → main PRを再作成する

### Key Patterns

**Supabase Clients** (`src/lib/supabase/`):
- `client.ts` - Browser client for client components
- `server.ts` - Server client for RSC + `createServiceClient()` for admin operations (bypasses RLS)
- `middleware.ts` - Session refresh and route protection logic

**IMPORTANT - Supabase Auth in Client Components**:
When using `onAuthStateChange` callback, use `.then()` instead of `async/await` for database queries. Using `await` inside the callback can cause promises to hang:
```typescript
// CORRECT - use .then() with error handler as second argument
supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user) {
    supabase.from("profiles").select("role").eq("id", session.user.id).single()
      .then(
        ({ data }) => { /* handle data */ },
        () => { /* handle error */ }
      );
  }
});

// INCORRECT - await may hang
supabase.auth.onAuthStateChange(async (_event, session) => {
  const { data } = await supabase.from("profiles")... // May not resolve
});
```

**Authentication Flow**:
- Google OAuth via Supabase Auth
- Profile auto-created on signup via database trigger
- Admin check: `/admin/setup` allows first user to become admin when no admins exist

**Route Protection** (`src/middleware.ts`):
- `/archives`, `/settings` - Requires login
- `/admin/*` (except `/admin/setup`) - Requires admin role
- `/admin/setup` - Public (for initial admin creation when none exist)
- `/restaurants/[id]` - Public restaurant detail page

**Data Model** (Google ToS compliant):
- `restaurants` - Admin-curated data (name, description, phone, hours, photo, links, location)
- `collections` - Monthly themed collections with `is_displayed` flag (only one can be displayed at a time)
- `collection_restaurants` - Junction table linking restaurants to collections
- `place_details_cache` - **Only stores Place ID + coordinates** (data allowed for indefinite caching per Google ToS)
- `ai_analysis` - Gemini-generated summaries and scores
- `restaurants_with_details` - View joining restaurants + cache + AI

**Collection Display System**:
- Only one collection can have `is_displayed = TRUE` at a time (enforced by DB trigger)
- Home page shows dropdown to switch between `status = 'active'` collections (user-local, stored in localStorage)
- Default display uses the `is_displayed = TRUE` collection
- Set displayed collection via "マップに表示" button in admin collections page
- Collections must have `status = 'active'` to appear in the user-facing dropdown

**Map Components** (`src/components/map/`):
- `MapProvider` wraps APIProvider with API key
- `RestaurantMapContent` - Client component managing collection state + localStorage persistence
- `RestaurantMap` renders map with clustering and markers
- `RestaurantMarker` uses AdvancedMarker + InfoWindow
- `CollectionSelector` - Dropdown banner for switching between active collections
- Grid-based clustering at zoom < 14, individual markers at zoom >= 14
- Grid size formula: `Math.pow(2, 14 - currentZoom) * 0.01`

**Overlay System** (`src/contexts/overlay-context.tsx`):
- Context-based modals for login, settings, archives, restaurant details
- Types: `"archives" | "restaurant-detail" | "login" | "settings" | null`
- Use `openOverlay()` instead of navigation for seamless UX on the map page

**Google Places API Integration** (`src/app/api/admin/places/`):
- `search/route.ts` - 店舗名+住所からPlace IDを自動検索（Text Search API）。CSVインポート・フォームの両方で使用
- `coordinates/route.ts` - Place IDから座標を取得。単体モード（`{ place_id }`）とバッチモード（`{ place_ids: [] }`）対応
- どちらも `place_details_cache` に結果を自動キャッシュ（座標に加えGoogle評価`rating`/`user_ratings_total`も同じAPIコールで取得・保存）
- `cron/refresh-ratings/route.ts` - Vercel Cron（`vercel.json`、毎日実行）で公開中（`status = 'published'`）店舗の、25日以上経過したGoogle評価キャッシュだけをバッチ再取得。非公開店舗の評価は再取得せず、30日（ToS上限）を超えたらAPIを呼ばずにDB上で消去する。ユーザーの店舗詳細閲覧時にはGoogle APIを呼ばず、常に`place_details_cache`から読むだけなので追加コスト・遅延なし
- 食べログ評価は公式APIが無く規約でスクレイピング禁止のため、`restaurants.tabelog_rating`に管理者が手動入力（`restaurants_with_details`ビューの`average_rating`がGoogle評価との平均を自動計算）
- **APIキー制限**: `GOOGLE_PLACES_API_KEY`（サーバー用）はHTTPリファラー制限だとブロックされる。「なし」または「IPアドレス」制限を使用

**Photo Handling**:
- Store direct `photo_url` in `restaurants` table (manually curated)
- Legacy: Proxy API at `/api/photos/[reference]` for Google photo references (if any remain)

### Admin Dashboard

Admin pages at `/admin/*` with sidebar navigation:
- `/admin` - Dashboard with stats, current displayed collection info
- `/admin/restaurants` - List, search, filter 飲食店 (restaurants)
- `/admin/restaurants/new` - Add restaurant form
- `/admin/restaurants/[id]` - Edit restaurant
- `/admin/restaurants/import` - CSV bulk import（Place ID未入力行はGoogle Places APIで自動検索）
- `/admin/collections` - Collection management with "マップに表示" controls
- `/admin/collections/new` - Create new collection
- `/admin/collections/[id]` - Edit collection, manage member restaurants
- `/admin/users` - User management（ロール変更・ユーザー削除）
- `/admin/setup` - Initial admin setup (accessible without admin role)

Admin role shown in header user menu only for users with `profiles.role = 'admin'`.

**User Deletion** (`/api/admin/users/delete`): 自分自身と最後の管理者の削除を防止。関連データ（user_archives → profiles → auth user）をカスケード削除。

### Database Schema

Key tables: `profiles`, `restaurants`, `collections`, `place_details_cache`, `user_archives`, `ai_analysis`, `pipeline_jobs`

Migrations in `supabase/migrations/`:
- `001_schema.sql` - Tables, enums, triggers, functions
- `002_rls_policies.sql` - Row-level security policies
- `003_collection_display.sql` - `is_displayed` column + single-display trigger
- `004_simplify_place_cache.sql` - Google ToS準拠のためキャッシュ簡素化、飲食店テーブルに手動フィールド追加

User roles: `admin` (full access) | `member` (view + archive)

**Database Functions (RPC)**:
- `is_admin()` - Check if current user has admin role
- `toggle_archive(p_restaurant_id)` - Toggle restaurant in user's archive, returns new state
- `get_stale_cache_entries(limit_count)` - Get place_details_cache entries older than 30 days

### Environment Variables

開発用環境変数は `.env` に設定済み（コミット済み）。ローカルで上書きする場合は `.env.local` を作成。

| 変数 | 用途 |
|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase公開キー |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabaseサービスロールキー（RLSバイパス） |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps API（クライアント） |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Google Maps Map ID |
| `GOOGLE_PLACES_API_KEY` | Google Places API（サーバー）※HTTPリファラー制限NG、「なし」or「IP制限」を使用 |
| `GEMINI_API_KEY` | Gemini AI（オプション） |
| `CRON_SECRET` | Vercel Cronからの `/api/cron/refresh-ratings` 呼び出し認証用（Vercel設定時は自動でBearerトークンとして送信される） |

## File Locations

| Purpose | Location |
|---------|----------|
| Route protection | `src/middleware.ts` |
| Supabase clients | `src/lib/supabase/client.ts`, `server.ts`, `middleware.ts` |
| Database types | `src/types/database.ts` |
| Context providers | `src/contexts/` |
| Map components | `src/components/map/` |
| Admin components | `src/components/admin/` |
| DB migrations | `supabase/migrations/` |
| Slash commands | `.claude/commands/` |

API routes follow App Router convention: `src/app/api/<path>/route.ts` (e.g., `/api/admin/places/search` → `src/app/api/admin/places/search/route.ts`)

## Development Guidelines

チーム開発時のルール：

| 項目 | ルール |
|------|--------|
| UI言語 | 日本語優先（例: 「レストラン」→「飲食店」） |
| UIテーマ | オレンジ(`#ff751f`)/白基調、黒枠線は使用しない |
| コンポーネント | コンパクトなサイズを優先 |
| レイアウト | ナビゲーションは下部、ユーザーアイコンは右上 |
| コミット | 日本語、動詞で始める（追加, 修正, 更新, 削除） |

## Code Style

### ブランドカラー・Tailwind CSS
- ブランドカラー: `#ff751f`（ロゴの背景色）。ナビバー・ユーザーボタン等は `style={{ backgroundColor: "#ff751f" }}` で指定
- ボーダー: `border-orange-200` を優先（`border-gray-300` は避ける）
- グラデーション: `from-orange-500 to-amber-500`
- ボタン: 白背景 + オレンジテキスト or オレンジ背景 + 白テキスト
- 影: `shadow-lg shadow-orange-500/30` でブランドカラーを強調

### ロゴ画像
- `src/app/icon.png` — Next.js favicon専用（App Router規約）。`<img>`タグから参照不可
- `public/logo.png` — コンポーネント内の`<img>`タグで使用（`src="/logo.png"`）

### Dark Mode対応
- OSがダークモードでも管理画面は白背景のため、`globals.css`でフォーム要素のテキスト色を`#171717`に強制
- `@media (prefers-color-scheme: dark)` のCSS変数はマップ等に影響するため削除しない

### Google Maps InfoWindow
- `globals.css` でInfoWindowのスタイルを大幅にカスタマイズ（オレンジグラデーション背景、デフォルト閉じるボタン非表示、角丸12px）
- InfoWindow修正時は `.gm-style-iw` 系のCSSクラスを確認すること

### コンポーネント
- サーバーコンポーネント: デフォルト（ディレクティブなし）
- クライアントコンポーネント: `"use client"` を先頭に追加
- Props型: 明示的に定義
- アイコン: インラインSVGを使用（lucide-react等のライブラリは未導入）

## Git Workflow

- **ブランチ**: `<type>/<description>-<github-username>` 形式
  - 例: `feature/add-search-takuyayamaguchi`, `fix/map-bug-devlincrew`
  - type: `feature`, `fix`, `refactor`, `docs`
- **コミット**: 日本語、動詞で始める
  - 追加: 新機能やファイル追加
  - 修正: バグ修正
  - 更新: 既存機能の変更
  - 削除: 不要なコードやファイルの削除
- **PR**: developブランチへマージ、日本語タイトル・説明

## Custom Slash Commands

| コマンド | 引数 | 説明 |
|----------|------|------|
| `/push-pr` | `[branch-name] [PR-title]` | フィーチャーブランチ作成→プッシュ→developへPR |
| `/sync` | なし | developの最新を取得してリベース |
| `/db-migrate` | `<migration-name>` | Supabaseマイグレーション作成 |
| `/component` | `<name> [path]` | プロジェクトスタイルでコンポーネント作成 |
| `/api-route` | `<route-path>` | Next.js App Router用APIルート作成 |
| `/fix-lint` | なし | ESLintエラーを確認して自動修正 |
| `/resolve-issue` | `<issue-number>` | Issue内容からブランチ作成・実装・テスト・PR作成を自動実行 |

**注意**: `/push-pr` はmain/developブランチにいる場合、自動でフィーチャーブランチを作成し、GitHubユーザー名を末尾に付与します。

## AI Agent Workflows (GitHub Actions)

リポジトリには GitHub Actions で動作する Claude Code エージェントが組み込まれています。

### 1. DeepSeek Issue 自動解決ジョブ (`deepseek-issue-solver.yml`)
DeepSeek の Anthropic 互換 API（`https://api.deepseek.com/anthropic`）と `anthropics/claude-code-action` を組み合わせ、Issue の内容を自動で読み取り、ブランチ作成・コード変更・テスト実行・PR作成まで行います。

- **起動方法**:
  - **ラベル付与**: Issue に `deepseek`、`agent`、`solve-with-deepseek`、`solve-with-ai` のいずれかのラベルを付ける
  - **コメント**: Issue に `@deepseek`、`/deepseek`、`/agent` のいずれかをコメントする
  - **手動実行**: GitHub Actions タブの「DeepSeek Issue Solver」から「Run workflow」で Issue 番号を入力（モデル `deepseek-flash` / `deepseek-v4-pro` 選択可）
- **必要設定**:
  - GitHub リポジトリの Secrets に `DEEPSEEK_API_KEY` を登録（未設定時は `.env` の `DEEPSEEK_API_KEY` にフォールバック）
  - Settings > Actions > General > Workflow permissions で「Read and write permissions」を有効化
  - Settings > Actions > General で「Allow GitHub Actions to create and approve pull requests」を有効化

### 2. Claude Issue 自動解決ジョブ (`claude-issue-solver.yml`)
Anthropic API を直接利用して Issue を自動解決するジョブです。

- **起動方法**:
  - **ラベル付与**: Issue に `claude` ラベルを付ける
  - **コメント**: Issue に `@claude` とコメントする
  - **手動実行**: GitHub Actions タブの「Claude Issue Solver」から「Run workflow」で Issue 番号を入力
- **必要設定**:
  - GitHub リポジトリの Secrets に `ANTHROPIC_API_KEY` を登録

### 3. PR インタラクティブ対応ジョブ (`claude.yml`)
PR 上で `@claude` とメンションすることで、追加の修正依頼やコードレビュー対応を自動で行います。
