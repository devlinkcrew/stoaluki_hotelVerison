import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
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

    // Get request body
    const { userId, role } = await request.json();

    if (!userId || !role) {
      return NextResponse.json(
        { error: "ユーザーIDと権限が必要です" },
        { status: 400 }
      );
    }

    if (role !== "admin" && role !== "member") {
      return NextResponse.json(
        { error: "無効な権限です" },
        { status: 400 }
      );
    }

    // Prevent self-demotion
    if (userId === user.id) {
      return NextResponse.json(
        { error: "自分自身の権限は変更できません" },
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

    // If demoting an admin, ensure at least one admin remains
    if (targetProfile.role === "admin" && role === "member") {
      const { count: adminCount } = await serviceClient
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "admin");

      if ((adminCount ?? 0) <= 1) {
        return NextResponse.json(
          { error: "最後の管理者は降格できません" },
          { status: 400 }
        );
      }
    }

    // Update user role
    const { error: updateError } = await serviceClient
      .from("profiles")
      .update({ role })
      .eq("id", userId);

    if (updateError) {
      console.error("Failed to update role:", updateError);
      return NextResponse.json(
        { error: "権限の更新に失敗しました" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `ユーザーを${role === "admin" ? "管理者" : "メンバー"}に変更しました`,
    });
  } catch (error) {
    console.error("Role update error:", error);
    return NextResponse.json(
      { error: "エラーが発生しました" },
      { status: 500 }
    );
  }
}
