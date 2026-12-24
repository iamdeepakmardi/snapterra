import { Webhooks } from "@dodopayments/nextjs";
import prisma from "@/lib/prisma";
import { isProduction } from "@/lib/env";
import { getUserIdFromPayload, updateUserProStatus, markSubscriptionAsCancelled } from "@/lib/webhooks";

const webhookKey = process.env.DODO_WEBHOOK_SECRET;
if (!webhookKey && isProduction) {
  console.error("[SDK Webhook] DODO_WEBHOOK_SECRET is not configured in production!");
}

export const POST = Webhooks({
  webhookKey: webhookKey || "ZHVtbXlfc2VjcmV0X2Zvcl9idWlsZA==",

  onSubscriptionActive: async (payload) => {
    const { data } = payload;
    const userId = await getUserIdFromPayload(data);

    console.log(`[SDK Webhook] subscription.active: sub_id=${data.subscription_id}, userId=${userId}`);

    if (userId) {
      await updateUserProStatus({
        userId,
        subscriptionId: data.subscription_id,
        isPro: true,
        dodoCustomerId: data.customer?.customer_id,
      });
    }
  },

  onSubscriptionUpdated: async (payload) => {
    const { data } = payload;
    const userId = await getUserIdFromPayload(data);

    console.log(`[SDK Webhook] subscription.updated: sub_id=${data.subscription_id}, status=${data.status}, userId=${userId}`);

    const isPro = data.status === "active" || data.status === "on_hold";
    const isCancelled = data.status === "cancelled";

    if (isCancelled) {
      await markSubscriptionAsCancelled(userId, data.subscription_id);
    } else {
      await updateUserProStatus({
        userId,
        subscriptionId: data.subscription_id,
        isPro,
      });
    }
  },

  onDunningStarted: async (payload) => {
    console.log(`[SDK Webhook] dunning.started: sub_id=${payload.data.subscription_id}. Access preserved.`);
  },

  onDunningRecovered: async (payload) => {
    console.log(`[SDK Webhook] dunning.recovered: sub_id=${payload.data.subscription_id}.`);
  },

  onSubscriptionFailed: async (payload) => {
    const { data } = payload;
    console.log(`[SDK Webhook] subscription.failed: sub_id=${data.subscription_id}.`);
    await updateUserProStatus({
      subscriptionId: data.subscription_id,
      isPro: false,
    });
  },

  onPaymentSucceeded: async (payload) => {
    const { data } = payload;
    const userId = await getUserIdFromPayload(data);
    console.log(`[SDK Webhook] payment.succeeded: userId=${userId}`);

    if (userId) {
      await prisma.users.update({
        where: { id: userId },
        data: { is_pro: true },
      });
    }
  },

  onSubscriptionCancelled: async (payload) => {
    const { data } = payload;
    const userId = await getUserIdFromPayload(data);
    console.log(`[SDK Webhook] subscription.cancelled: sub_id=${data.subscription_id}, userId=${userId}`);
    await markSubscriptionAsCancelled(userId, data.subscription_id);
  },

  onSubscriptionExpired: async (payload) => {
    const { data } = payload;
    const userId = await getUserIdFromPayload(data);
    console.log(`[SDK Webhook] subscription.expired: sub_id=${data.subscription_id}, userId=${userId}`);

    await updateUserProStatus({
      userId,
      subscriptionId: data.subscription_id,
      isPro: false,
    });
  },

  onPayload: async (payload) => {
    console.log(`[SDK Webhook] Received ${payload.type} event`);
  },
});
