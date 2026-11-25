import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "認証されていません" },
        { status: 401 }
      );
    }

    const { userId } = await request.json();

    if (user.id !== userId) {
      return NextResponse.json(
        { error: "権限がありません" },
        { status: 403 }
      );
    }

    const { error: archivesError } = await supabase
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

    const { error: collectionsError } = await supabase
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

    const { error: votesError } = await supabase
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

    const { error: profileError } = await supabase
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

    const { error: authError } = await supabase.auth.admin.deleteUser(userId);

    if (authError) {
      console.error("Auth deletion error:", authError);
      return NextResponse.json(
        { error: "アカウント削除に失敗しました" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: "アカウントを削除しました" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete account error:", error);
    return NextResponse.json(
      { error: "予期しないエラーが発生しました" },
      { status: 500 }
    );
  }
}
