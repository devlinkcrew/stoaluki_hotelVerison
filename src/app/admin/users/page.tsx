import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import { UserActions } from "@/components/admin/user-role-form";

export default async function AdminUsersPage() {
  const supabase = await createClient();
  const serviceClient = createServiceClient();

  // Get current user
  const {
    data: { user: currentUser },
  } = await supabase.auth.getUser();

  // Get all profiles using service client (bypasses RLS)
  const { data: profiles, error } = await serviceClient
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch profiles:", error);
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#2d5a4c] rounded-2xl shadow-lg p-6">
        <h1 className="text-2xl font-bold text-white">ユーザー管理</h1>
        <p className="mt-1 text-sm text-white/80">
          登録ユーザーの一覧と権限管理
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-emerald-50 border-b border-emerald-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  ユーザー
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  メールアドレス
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  権限
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  登録日
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-[#2d5a4c] uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {profiles && profiles.length > 0 ? (
                profiles.map((profile) => (
                  <tr key={profile.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {profile.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element -- Googleアカウント等の任意ドメインのアバターURL
                          <img
                            src={profile.avatar_url}
                            alt=""
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-500">
                            <UserIcon className="w-5 h-5" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900">
                            {profile.display_name || "名前未設定"}
                          </p>
                          {profile.id === currentUser?.id && (
                            <span className="text-xs text-[#2d5a4c]">
                              あなた
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {profile.email}
                    </td>
                    <td className="px-6 py-4">
                      <RoleBadge role={profile.role} />
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(profile.created_at).toLocaleDateString("ja-JP")}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {profile.id !== currentUser?.id && (
                        <UserActions
                          userId={profile.id}
                          currentRole={profile.role}
                          displayName={profile.display_name || profile.email || "名前未設定"}
                        />
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="text-gray-500">
                      <div className="w-16 h-16 mx-auto mb-4 bg-emerald-100 rounded-full flex items-center justify-center">
                        <UserIcon className="w-8 h-8 text-[#2d5a4c]" />
                      </div>
                      <p className="font-medium text-gray-700">ユーザーが見つかりません</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-emerald-50 rounded-xl p-4">
        <h3 className="font-medium text-[#2d5a4c] mb-2">権限について</h3>
        <ul className="text-sm text-emerald-900 space-y-1">
          <li>
            <strong>管理者 (admin)</strong>: 管理画面へのアクセス、ホテル・旅館・コレクションの管理、ユーザー権限の変更が可能
          </li>
          <li>
            <strong>メンバー (member)</strong>: ホテル・旅館の閲覧、お気に入り保存が可能
          </li>
        </ul>
      </div>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const isAdmin = role === "admin";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        isAdmin
          ? "bg-emerald-100 text-[#2d5a4c]"
          : "bg-gray-100 text-gray-700"
      }`}
    >
      {isAdmin ? "管理者" : "メンバー"}
    </span>
  );
}

function UserIcon({ className }: { className?: string }) {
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
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  );
}
