import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// This endpoint is used to set up the first admin user
// It should only work when there are no admins in the system

export async function POST() {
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
        { error: "ログインが必要です" },
        { status: 401 }
      );
    }

    // Check if there are any admins
    const { count: adminCount } = await serviceClient
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "admin");

    if (adminCount && adminCount > 0) {
      // Check if current user is admin
      const { data: currentProfile } = await serviceClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (currentProfile?.role === "admin") {
        return NextResponse.json({
          message: "既に管理者として設定されています",
          isAdmin: true,
        });
      }

      return NextResponse.json(
        { error: "既に管理者が存在します。既存の管理者に権限付与を依頼してください。" },
        { status: 403 }
      );
    }

    // No admins exist, set current user as admin
    const { error: updateError } = await serviceClient
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", user.id);

    if (updateError) {
      console.error("Failed to set admin:", updateError);
      return NextResponse.json(
        { error: "管理者権限の設定に失敗しました" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "管理者として設定されました",
      isAdmin: true,
    });
  } catch (error) {
    console.error("Admin setup error:", error);
    return NextResponse.json(
      { error: "エラーが発生しました" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const supabase = await createClient();
    const serviceClient = createServiceClient();

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ isLoggedIn: false, isAdmin: false });
    }

    // Check if user is admin
    const { data: profile } = await serviceClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    // Check admin count
    const { count: adminCount } = await serviceClient
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "admin");

    return NextResponse.json({
      isLoggedIn: true,
      isAdmin: profile?.role === "admin",
      hasAnyAdmin: (adminCount ?? 0) > 0,
      userId: user.id,
      email: user.email,
    });
  } catch (error) {
    console.error("Admin check error:", error);
    return NextResponse.json(
      { error: "エラーが発生しました" },
      { status: 500 }
    );
  }
}
