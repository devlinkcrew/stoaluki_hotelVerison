# stoaluki_hotelVerison

やどあるき

---

# Storewalk（すとあるき）

月ごとにテーマを設けた飲食店コレクションをインタラクティブなマップ上で表示する、キュレーション型グルメ発見アプリです。

## クイックスタート

```bash
git clone https://github.com/devlinkcrew/storewalk_stoaruki.git
cd storewalk_stoaruki
npm install
npm run dev
```

http://localhost:3000 でアプリケーションにアクセスできます。

> 環境変数（`.env`）とデータベースは共有済みのため、追加の設定は不要です。

## 主な機能

- **マップ表示**: Google Maps上に飲食店をマーカーで表示、ズームレベルに応じた自動クラスタリング
- **コレクション管理**: 月間テーマに沿った飲食店コレクションを作成・公開
- **飲食店データ自動補完**: Google Places APIでデータを自動取得・キャッシュ（30日更新）
- **AI分析**: Gemini AIによる飲食店の要約・スコアリング
- **お気に入り保存**: ユーザーごとの飲食店アーカイブ機能
- **管理画面**: 飲食店・コレクション・ユーザー管理

## デプロイ

**本番URL:** https://sutoaruki.vercel.app

| トリガー | デプロイ先 |
|----------|-----------|
| `main` ブランチへのマージ | 本番環境に自動デプロイ |
| 他のブランチへのプッシュ | プレビュー環境に自動デプロイ |

Vercelでホスティングされており、GitHubと連携して自動デプロイが設定されています。

## 技術スタック

| カテゴリ | 技術 |
|----------|------|
| フレームワーク | Next.js 16 (App Router), React 19 + React Compiler |
| 言語 | TypeScript |
| データベース | Supabase (PostgreSQL + Auth + RLS) |
| マップ | @vis.gl/react-google-maps |
| スタイリング | Tailwind CSS 4 |
| データ取得 | SWR (クライアント), Server Components (初期ロード) |
| ホスティング | Vercel |

## コマンド

```bash
npm run dev      # 開発サーバー起動
npm run build    # 本番ビルド
npm run start    # 本番サーバー起動
npm run lint     # ESLintチェック
```

## プロジェクト構成

```
src/
├── app/                    # Next.js App Router
│   ├── admin/              # 管理画面
│   ├── api/                # APIルート
│   ├── auth/               # 認証ページ
│   └── page.tsx            # トップページ（マップ）
├── components/
│   ├── admin/              # 管理画面コンポーネント
│   └── map/                # マップ関連コンポーネント
├── contexts/               # React Context
├── lib/
│   └── supabase/           # Supabaseクライアント
└── types/                  # TypeScript型定義

supabase/
└── migrations/             # DBマイグレーション
```

## 管理画面

初回アクセス時、`/admin/setup` で最初の管理者を登録できます（管理者が存在しない場合のみ）。

| パス | 機能 |
|------|------|
| `/admin` | ダッシュボード |
| `/admin/restaurants` | 飲食店一覧・検索 |
| `/admin/restaurants/new` | 飲食店追加 |
| `/admin/restaurants/import` | CSV一括インポート |
| `/admin/collections` | コレクション管理 |
| `/admin/users` | ユーザー管理 |

## 開発ガイドライン

### コミット規約

日本語で記述し、動詞で始める: `追加`, `修正`, `更新`, `削除`

```bash
git commit -m "追加: 飲食店詳細のお気に入りボタン"
git commit -m "修正: マップのクラスタリング表示バグ"
```

### ブランチ命名

`<type>/<description>-<github-username>` 形式

```bash
feature/add-search-takuyayamaguchi   # 新機能
fix/map-bug-takuyayamaguchi          # バグ修正
refactor/api-cleanup-takuyayamaguchi # リファクタリング
```

### UIテーマ

- カラー: オレンジ/白基調
- ボーダー: `border-orange-200`（黒枠線は使用しない）
- グラデーション: `from-orange-500 to-amber-500`

## Claude Code

このプロジェクトでは、[Claude Code](https://claude.ai/code)用のカスタムスラッシュコマンドを用意しています。

| コマンド | 説明 |
|----------|------|
| `/push-pr` | フィーチャーブランチ作成→プッシュ→developへPR |
| `/sync` | developブランチの最新を取得してリベース |
| `/db-migrate` | 新しいSupabaseマイグレーションファイルを作成 |
| `/component` | プロジェクトスタイルに沿った新規コンポーネントを作成 |
| `/api-route` | Next.js App Router用のAPIルートを作成 |
| `/fix-lint` | ESLintエラーを確認して自動修正 |

詳細は `CLAUDE.md` を参照してください。

## ライセンス

Private
