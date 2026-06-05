"use client";

import { useUserQuery } from "@/hooks/useUser";
import { useQueryClient } from "@tanstack/react-query";
import api from "@/lib/axios";
import { toast } from "sonner";
import { ProfileSection } from "@/components/settings/ProfileSection";
import { SubscriptionSection } from "@/components/settings/SubscriptionSection";
import { StorageSection } from "@/components/settings/StorageSection";
import { StatsSection } from "@/components/settings/StatsSection";

export default function SettingsPage() {
  const { data: user } = useUserQuery();
  const queryClient = useQueryClient();

  const handleCancelSubscription = async () => {
    if (
      !confirm(
        "Are you sure you want to cancel your subscription? You will lose Pro features at the end of your billing cycle.",
      )
    ) {
      return;
    }

    try {
      await api.post("/billing/cancel");
      toast.success(
        "Subscription cancellation requested. It may take a few moments to update.",
      );
      queryClient.invalidateQueries({ queryKey: ["user"] });
    } catch {
      toast.error(
        "Failed to cancel subscription. Please try again or contact support.",
      );
    }
  };

  const storageLimit = user?.is_pro
    ? 10 * 1024 * 1024 * 1024
    : 100 * 1024 * 1024; // 10GB Pro, 100MB Free
  const storageUsed = parseInt(user?.storage_used || "0");
  const storagePercent = Math.min(
    Math.round((storageUsed / storageLimit) * 100),
    100,
  );

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="flex-1 overflow-y-auto bg-white p-6 lg:p-10">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-black">
            Settings
          </h1>
          <p className="text-zinc-500 mt-2 text-lg">
            Manage your digital command center and subscription.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ProfileSection user={user} />
          <SubscriptionSection
            user={user}
            onCancel={handleCancelSubscription}
          />
        </div>

        <StorageSection
          user={user}
          storagePercent={storagePercent}
          storageUsed={storageUsed}
          storageLimit={storageLimit}
          formatSize={formatSize}
        />

        <StatsSection />
      </div>
    </div>
  );
}
