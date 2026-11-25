import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { display_name } = body;

    if (typeof display_name !== "string" || display_name.trim().length === 0) {
      return NextResponse.json(
        { error: "表示名を入力してください" },
        { status: 400 }
      );
    }

    if (display_name.length > 50) {
      return NextResponse.json(
        { error: "表示名は50文字以内で入力してください" },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("profiles")
      .update({ display_name: display_name.trim() })
      .eq("id", user.id);

    if (error) {
      console.error("Failed to update profile:", error);
      return NextResponse.json(
        { error: "プロフィールの更新に失敗しました" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { error: "サーバーエラーが発生しました" },
      { status: 500 }
    );
  }
}
