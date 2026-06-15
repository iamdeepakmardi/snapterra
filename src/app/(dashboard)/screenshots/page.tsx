"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Image as ImageIcon,
  Loader2,
  Trash2,
  X,
  Search,
  Zap,
  Check,
  ArrowRight,
} from "lucide-react";
import {
  useScreenshotsQuery,
  useDeleteScreenshotMutation,
  useRemoveScreenshotTagMutation,
  Screenshot,
} from "@/hooks/useScreenshots";
import { useUserQuery } from "@/hooks/useUser";
import useDebounce from "@/hooks/useDebounce";
import ImageModal from "@/components/ImageModal";
import Image from "next/image";
import { toast } from "sonner";
import Link from "next/link";

export default function ScreenshotsPage() {
  const { data: user, isLoading: isUserLoading } = useUserQuery();
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const observerTarget = useRef<HTMLDivElement>(null);
  const deleteMutation = useDeleteScreenshotMutation();
  const removeTagMutation = useRemoveScreenshotTagMutation();

  const isPro = !!user?.is_pro;

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useScreenshotsQuery(debouncedSearch, isPro);

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [target] = entries;
      if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage],
  );

  useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;

    const observer = new IntersectionObserver(handleObserver, {
      threshold: 0.1,
    });

    observer.observe(element);
    return () => observer.unobserve(element);
  }, [handleObserver]);

  const onDelete = async (id: number) => {
    toast.info("Deleting screenshot...", { id: "delete-screenshot" });
    deleteMutation.mutate(id, {
      onSuccess: () =>
        toast.success("Screenshot deleted", { id: "delete-screenshot" }),
      onError: () =>
        toast.error("Failed to delete screenshot", { id: "delete-screenshot" }),
    });
  };

  const onRemoveTag = async (screenshotId: number, tagName: string) => {
    removeTagMutation.mutate(
      { screenshotId, tagName },
      {
        onSuccess: () => toast.success(`Removed tag: ${tagName}`),
        onError: () => toast.error("Failed to remove tag"),
      },
    );
  };

  const screenshots = data?.pages.flat() || [];

  if (isUserLoading) {
    return (
      <div className="flex-1 flex justify-center items-center py-20 bg-white">
        <Loader2 size={32} className="animate-spin text-zinc-200" />
      </div>
    );
  }

  return (
    <>
      <header className="h-16 border-b border-zinc-100 flex items-center justify-between px-4 lg:px-8 bg-white shrink-0">
        <div className="flex items-center gap-4 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-black text-lg tracking-tight shrink-0">
              Screenshots
            </h2>
            {!isPro && (
              <span className="flex items-center gap-1 bg-[#f06548]/10 text-[#f06548] px-2 py-0.5 rounded-full text-[10px] font-bold border border-[#f06548]/20 uppercase tracking-wider animate-pulse">
                <Zap size={10} className="fill-[#f06548]" />
                Pro
              </span>
            )}
          </div>
          {isPro && (
            <div className="relative max-w-md w-full hidden sm:block">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                size={16}
              />
              <input
                type="text"
                placeholder="Search screenshots by title or tags..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#f06548]/10 focus:border-[#f06548] transition-all"
              />
            </div>
          )}
        </div>
        {isPro && (
          <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest hidden md:block">
            {screenshots.length} ITEMS
          </div>
        )}
      </header>

      <section className="flex-1 overflow-y-auto bg-white">
        {!isPro ? (
          <div className="h-full min-h-[550px] bg-linear-gradient-to-br from-[#f06548]/5 via-white to-orange-50/20 flex flex-col items-center justify-center p-6 lg:p-12 text-center">
            <div className="max-w-md w-full bg-white/80 backdrop-blur-md rounded-3xl border border-zinc-150 p-8 shadow-xl shadow-zinc-200/50 hover:shadow-2xl transition-all duration-300">
              <div className="mx-auto w-14 h-14 bg-linear-gradient-to-tr from-[#f06548] to-[#ff8c75] rounded-2xl flex items-center justify-center text-white shadow-lg shadow-[#f06548]/20 mb-6 hover:scale-105 transition-transform duration-300">
                <Zap size={24} className="fill-current" />
              </div>

              <h3 className="text-2xl font-extrabold text-black tracking-tight mb-3">
                Unlock Screenshot Vault
              </h3>
              <p className="text-zinc-500 text-sm mb-8 max-w-sm mx-auto leading-relaxed">
                Save, view, and organize all your inspiration in one
                high-performance dashboard with Snapterra Pro.
              </p>

              <ul className="space-y-4 text-left max-w-xs mx-auto mb-8">
                {[
                  {
                    title: "10GB Cloud Storage",
                    desc: "Keep thousands of high-res screenshots.",
                  },
                  {
                    title: "Unlimited Uploads",
                    desc: "Add visual bookmarks without limits.",
                  },
                  {
                    title: "Smart Tags & Organization",
                    desc: "Easily search and filter through tags.",
                  },
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <div className="bg-[#f06548]/10 text-[#f06548] p-1.5 rounded-lg shrink-0 mt-0.5">
                      <Check size={14} className="stroke-3" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-900 leading-none">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-zinc-500 mt-1">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <Link
                href="/upgrade"
                className="inline-flex items-center justify-center gap-2 w-full py-4 bg-black hover:bg-zinc-800 text-white rounded-2xl font-bold shadow-lg shadow-zinc-300 hover:shadow-zinc-400 active:scale-[0.98] transition-all duration-200"
              >
                <span>Upgrade to Pro for $6.9/mo</span>
                <ArrowRight size={16} />
              </Link>

              <p className="text-zinc-400 text-[10px] mt-4 font-medium flex items-center justify-center gap-1.5">
                <span>⚡ Secured by Dodo Payments</span>
                <span>•</span>
                <span>Cancel anytime</span>
              </p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={32} className="animate-spin text-zinc-200" />
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-500">
            Failed to load screenshots.
          </div>
        ) : screenshots.length > 0 ? (
          <div className="divide-y divide-zinc-100">
            {screenshots.map((item: Screenshot) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row items-start justify-between gap-4 px-4 lg:px-8 py-6 hover:bg-zinc-50 transition-colors"
              >
                <div className="flex flex-col sm:flex-row gap-4 flex-1 w-full">
                  <div
                    className="w-full sm:w-24 h-48 sm:h-16 shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => setPreviewImage(item.filename)}
                  >
                    <Image
                      height={16}
                      width={32}
                      src={item.filename}
                      alt={item.title}
                      className="w-full h-full object-cover rounded border border-zinc-200"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg sm:text-xl font-semibold text-black leading-tight wrap-break-words">
                      {item.title}
                    </h3>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {item.tags ? (
                        item.tags.split(",").map((tag: string, idx: number) => (
                          <span
                            key={idx}
                            className="flex items-center gap-1.5 bg-zinc-50 text-zinc-600 px-3 py-1 rounded-lg text-[10px] font-bold border border-zinc-100 group/tag hover:border-[#f06548]/30 hover:bg-[#f06548]/5 transition-all"
                          >
                            {tag.trim()}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemoveTag(item.id, tag.trim());
                              }}
                              className="p-0.5 rounded-full hover:bg-[#f06548]/10 text-zinc-300 hover:text-[#f06548] transition-colors"
                            >
                              <X size={10} />
                            </button>
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-zinc-400 italic">
                          No tags
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-start">
                  <button
                    onClick={() => onDelete(item.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}

            <div
              ref={observerTarget}
              className="h-10 flex justify-center items-center"
            >
              {isFetchingNextPage && (
                <Loader2 size={24} className="animate-spin text-zinc-300" />
              )}
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-zinc-400 p-8 text-center">
            <ImageIcon size={40} className="mb-4 text-zinc-100" />
            <p className="text-sm font-medium">Your library is empty</p>
          </div>
        )}
      </section>

      <ImageModal
        imageUrl={previewImage}
        onClose={() => setPreviewImage(null)}
      />
    </>
  );
}
