import prisma from "./prisma";
import { Prisma } from "@prisma/client";
import { parsePositiveInt } from "./validation";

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

  const parsedUserId = parsePositiveInt(userId);
  if (parsedUserId) return parsedUserId;

  if (data.customer?.email) {
    const user = await prisma.users.findFirst({
      where: {
        email: { equals: data.customer.email, mode: "insensitive" },
      },
      select: { id: true },
    });
    if (user) {
      return user.id;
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
    const data: Prisma.usersUpdateInput = {
      is_pro: isPro,
      subscription_id: subscriptionId,
      cancel_at_period_end: cancelAtPeriodEnd,
    };
    if (dodoCustomerId) {
      data.dodo_customer_id = dodoCustomerId;
    }
    await prisma.users.update({
      where: { id: userId },
      data,
    });
  } else {
    await prisma.users.updateMany({
      where: { subscription_id: subscriptionId },
      data: {
        is_pro: isPro,
        cancel_at_period_end: cancelAtPeriodEnd,
      },
    });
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
    await prisma.users.update({
      where: { id: userId },
      data: { cancel_at_period_end: true },
    });
  } else {
    await prisma.users.updateMany({
      where: { subscription_id: subscriptionId },
      data: { cancel_at_period_end: true },
    });
  }
}
