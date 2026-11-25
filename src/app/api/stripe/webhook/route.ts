import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  return new Stripe(key);
}

function userIdFromMetadata(
  meta: Stripe.Metadata | null | undefined
): string | null {
  if (!meta) return null;
  const u = meta.supabase_user_id;
  return typeof u === "string" && u.length > 0 ? u : null;
}

function subscriptionIsPremium(status: Stripe.Subscription.Status): boolean {
  return status === "active" || status === "trialing";
}

async function setPremium(userId: string, isPremium: boolean): Promise<void> {
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      is_premium: isPremium,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) {
    console.error("[stripe webhook] profiles update failed:", error);
    throw error;
  }
}

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json(
      { error: "Webhook が設定されていません" },
      { status: 500 }
    );
  }

  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "stripe-signature がありません" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (e) {
    console.error("Webhook signature verification failed:", e);
    return NextResponse.json({ error: "署名が無効です" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== "subscription") break;

        const userId =
          (session.client_reference_id &&
            session.client_reference_id.length > 0 &&
            session.client_reference_id) ||
          userIdFromMetadata(session.metadata);
        if (!userId) {
          console.error(
            "checkout.session.completed: client_reference_id / metadata.supabase_user_id がありません"
          );
          break;
        }

        if (
          session.payment_status !== "paid" &&
          session.payment_status !== "no_payment_required"
        ) {
          break;
        }

        await setPremium(userId, true);
        break;
      }
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = userIdFromMetadata(sub.metadata);
        if (!userId) break;
        await setPremium(userId, subscriptionIsPremium(sub.status));
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = userIdFromMetadata(sub.metadata);
        if (!userId) break;
        await setPremium(userId, false);
        break;
      }
      default:
        break;
    }
  } catch (e) {
    console.error("Webhook handler error:", e);
    return NextResponse.json({ error: "処理に失敗しました" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
