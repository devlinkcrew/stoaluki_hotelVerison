import { createClient, createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    const serviceClient = createServiceClient();

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "認証が必要です" },
        { status: 401 }
      );
    }

    // Check if current user is admin
    const { data: currentProfile } = await serviceClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (currentProfile?.role !== "admin") {
      return NextResponse.json(
        { error: "管理者権限が必要です" },
        { status: 403 }
      );
    }

    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: "ユーザーIDが必要です" },
        { status: 400 }
      );
    }

    // Prevent self-deletion
    if (userId === user.id) {
      return NextResponse.json(
        { error: "自分自身は削除できません" },
        { status: 400 }
      );
    }

    // Check if target user exists
    const { data: targetProfile, error: targetError } = await serviceClient
      .from("profiles")
      .select("id, role")
      .eq("id", userId)
      .single();

    if (targetError || !targetProfile) {
      return NextResponse.json(
        { error: "ユーザーが見つかりません" },
        { status: 404 }
      );
    }

    // Prevent deleting the last admin
    if (targetProfile.role === "admin") {
      const { count: adminCount } = await serviceClient
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "admin");

      if ((adminCount ?? 0) <= 1) {
        return NextResponse.json(
          { error: "最後の管理者は削除できません" },
          { status: 400 }
        );
      }
    }

    // Delete related data in order
    const { error: archivesError } = await serviceClient
      .from("user_archives")
      .delete()
      .eq("user_id", userId);

    if (archivesError) {
      console.error("Archives deletion error:", archivesError);
      return NextResponse.json(
        { error: "データ削除に失敗しました" },
        { status: 500 }
      );
    }

    const { error: collectionsError } = await serviceClient
      .from("user_collections")
      .delete()
      .eq("user_id", userId);

    if (collectionsError) {
      console.error("Collections deletion error:", collectionsError);
      return NextResponse.json(
        { error: "データ削除に失敗しました" },
        { status: 500 }
      );
    }

    const { error: votesError } = await serviceClient
      .from("ranking_votes")
      .delete()
      .eq("user_id", userId);

    if (votesError) {
      console.error("Votes deletion error:", votesError);
      return NextResponse.json(
        { error: "データ削除に失敗しました" },
        { status: 500 }
      );
    }

    const { error: profileError } = await serviceClient
      .from("profiles")
      .delete()
      .eq("id", userId);

    if (profileError) {
      console.error("Profile deletion error:", profileError);
      return NextResponse.json(
        { error: "プロフィール削除に失敗しました" },
        { status: 500 }
      );
    }

    // Delete auth user
    const { error: deleteAuthError } =
      await serviceClient.auth.admin.deleteUser(userId);

    if (deleteAuthError) {
      console.error("Auth deletion error:", deleteAuthError);
      return NextResponse.json(
        { error: "アカウント削除に失敗しました" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "ユーザーを削除しました",
    });
  } catch (error) {
    console.error("Delete user error:", error);
    return NextResponse.json(
      { error: "予期しないエラーが発生しました" },
      { status: 500 }
    );
  }
}
