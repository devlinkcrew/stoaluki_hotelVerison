import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";

export default async function DeleteAccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirectTo=/settings/delete-account");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const { count: archiveCount } = await supabase
    .from("user_archives")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 to-white">
      <div className="pt-12 pb-12 px-4">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
          >
            <BackIcon className="w-5 h-5" />
            ホームに戻る
          </Link>

          <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-red-100 rounded-full">
                <WarningIcon className="w-8 h-8 text-red-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  アカウントの削除
                </h1>
                <p className="text-gray-600">
                  この操作は取り消すことができません。慎重に確認してください。
                </p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 mb-6">
              <p className="text-sm text-gray-500 mb-1">削除するアカウント</p>
              <p className="font-medium text-gray-900">
                {profile?.display_name || "名前未設定"}
              </p>
              <p className="text-sm text-gray-600">{user.email}</p>
            </div>

            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">
                削除されるデータ
              </h2>
              <ul className="space-y-2">
                <li className="flex items-start gap-3">
                  <CheckIcon className="w-5 h-5 text-red-500 mt-0.5" />
                  <span className="text-gray-700">
                    プロフィール情報（表示名、登録日など）
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckIcon className="w-5 h-5 text-red-500 mt-0.5" />
                  <span className="text-gray-700">
                    お気に入り登録したホテル・旅館（{archiveCount ?? 0}件）
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckIcon className="w-5 h-5 text-red-500 mt-0.5" />
                  <span className="text-gray-700">
                    作成したコレクション
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckIcon className="w-5 h-5 text-red-500 mt-0.5" />
                  <span className="text-gray-700">
                    ランキング投票履歴
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
              <h3 className="font-semibold text-yellow-900 mb-2">
                重要な注意事項
              </h3>
              <ul className="space-y-1 text-sm text-yellow-800">
                <li>• 削除後、すべてのデータは即座に削除されます</li>
                <li>• 削除されたデータは復元できません</li>
                <li>• 同じメールアドレスで再度登録することは可能です</li>
              </ul>
            </div>

            <DeleteAccountForm userId={user.id} />
          </div>
        </div>
      </div>
    </div>
  );
}

function BackIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 19l-7-7 7-7"
      />
    </svg>
  );
}

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
      />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
}
