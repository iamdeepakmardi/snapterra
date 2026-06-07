import { query } from "./db";

interface DodoPayloadData {
  metadata?: {
    client_reference_id?: string;
    external_user_id?: string;
  };
  customer?: {
    metadata?: {
      client_reference_id?: string;
    };
    email?: string;
    customer_id?: string;
  };
}

export async function getUserIdFromPayload(
  data: DodoPayloadData,
): Promise<number | null> {
  const userId =
    data.metadata?.client_reference_id ||
    data.metadata?.external_user_id ||
    data.customer?.metadata?.client_reference_id;

  if (userId) return parseInt(userId);

  if (data.customer?.email) {
    const userResult = await query(
      "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
      [data.customer.email],
    );
    if (userResult.rows.length > 0) {
      return userResult.rows[0].id;
    }
  }

  return null;
}

/**
 * Updates user Pro status by either ID or Subscription ID.
 */
export async function updateUserProStatus({
  userId,
  subscriptionId,
  isPro,
  cancelAtPeriodEnd = false,
  dodoCustomerId,
}: {
  userId?: number | null;
  subscriptionId: string;
  isPro: boolean;
  cancelAtPeriodEnd?: boolean;
  dodoCustomerId?: string;
}) {
  if (userId) {
    await query(
      "UPDATE users SET is_pro = $1, subscription_id = $2, cancel_at_period_end = $3" +
        (dodoCustomerId ? ", dodo_customer_id = $4" : "") +
        " WHERE id = " +
        (dodoCustomerId ? "$5" : "$4"),
      dodoCustomerId
        ? [isPro, subscriptionId, cancelAtPeriodEnd, dodoCustomerId, userId]
        : [isPro, subscriptionId, cancelAtPeriodEnd, userId],
    );
  } else {
    await query(
      "UPDATE users SET is_pro = $1, cancel_at_period_end = $2 WHERE subscription_id = $3",
      [isPro, cancelAtPeriodEnd, subscriptionId],
    );
  }
}

/**
 * Marks subscription as cancelled (access remains until end of period).
 */
export async function markSubscriptionAsCancelled(
  userId: number | null,
  subscriptionId: string,
) {
  if (userId) {
    await query("UPDATE users SET cancel_at_period_end = true WHERE id = $1", [
      userId,
    ]);
  } else {
    await query(
      "UPDATE users SET cancel_at_period_end = true WHERE subscription_id = $1",
      [subscriptionId],
    );
  }
}
