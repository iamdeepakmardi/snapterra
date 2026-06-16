"use client";

import { useState, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  LogOut,
  Loader2,
  LayoutGrid,
  X,
  User as UserIcon,
  Zap,
} from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing";
import api from "@/lib/axios";
import { useCreateTaskMutation } from "@/hooks/useTasks";
import { useQueryClient } from "@tanstack/react-query";
import { useUserQuery, useLogoutMutation } from "@/hooks/useUser";
import { toast } from "sonner";
import { SidebarNav } from "./sidebar/SidebarNav";
import { SidebarForms } from "./sidebar/SidebarForms";

interface SidebarProps {
  onSuccess: () => void;
  onClose?: () => void;
}

const Sidebar = ({ onSuccess, onClose }: SidebarProps) => {
  const pathname = usePathname();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const createTaskMutation = useCreateTaskMutation();
  const queryClient = useQueryClient();
  const { data: user } = useUserQuery();
  const logoutMutation = useLogoutMutation();

  const [activeTab, setActiveTab] = useState<"screenshot" | "link" | "task">(
    "screenshot",
  );

  // Screenshot states
  const [screenshotTitle, setScreenshotTitle] = useState("");
  const [screenshotTags, setScreenshotTags] = useState("");

  // Link states
  const [linkTitle, setLinkTitle] = useState("");
  const [linkTags, setLinkTags] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  // Task states
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskScheduledDate, setTaskScheduledDate] = useState("");

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAnalyzeLink = async () => {
    if (!linkUrl) return;
    setIsAnalyzing(true);
    toast.info("Extracting page metadata & analyzing with AI...", {
      id: "ai-analyze",
    });
    try {
      let formattedUrl = linkUrl.trim();
      if (formattedUrl && !/^[a-zA-Z]+:\/\//.test(formattedUrl)) {
        formattedUrl = `https://${formattedUrl}`;
      }
      const { data } = await api.post("/ai/analyze-link", {
        url: formattedUrl,
      });
      if (data.title) setLinkTitle(data.title);
      if (data.tags) setLinkTags(data.tags);
      toast.success("AI Suggestions loaded!", { id: "ai-analyze" });
    } catch (err: unknown) {
      console.error(err);
      const errorData = err as { response?: { data?: { error?: string } } };
      const msg = errorData.response?.data?.error || "Failed to analyze link";
      toast.error(msg, { id: "ai-analyze" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeScreenshot = async (base64Image: string) => {
    setIsAnalyzing(true);
    toast.info("Analyzing image with Groq Vision...", { id: "ai-analyze" });
    try {
      const { data } = await api.post("/ai/analyze-screenshot", {
        image: base64Image,
      });
      if (data.title) setScreenshotTitle(data.title);
      if (data.tags) setScreenshotTags(data.tags);
      toast.success("AI Suggestions loaded!", { id: "ai-analyze" });
    } catch (err: unknown) {
      console.error(err);
      const errorData = err as { response?: { data?: { error?: string } } };
      const msg =
        errorData.response?.data?.error || "Failed to analyze screenshot";
      toast.error(msg, { id: "ai-analyze" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeTask = async () => {
    if (!taskTitle) return;
    setIsAnalyzing(true);
    toast.info("Refining task with AI...", { id: "ai-analyze" });
    try {
      const { data } = await api.post("/ai/analyze-task", {
        title: taskTitle,
        description: taskDescription,
      });
      if (data.title) setTaskTitle(data.title);
      if (data.description) setTaskDescription(data.description);
      if (data.scheduled_date) setTaskScheduledDate(data.scheduled_date);
      toast.success("Task optimized with AI!", { id: "ai-analyze" });
    } catch (err: unknown) {
      console.error(err);
      const errorData = err as { response?: { data?: { error?: string } } };
      const msg = errorData.response?.data?.error || "Failed to analyze task";
      toast.error(msg, { id: "ai-analyze" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const { startUpload, isUploading } = useUploadThing("screenshotUploader", {
    onClientUploadComplete: async () => {
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["screenshots"] });
      toast.success("Screenshot saved successfully");
      onSuccess();
    },
    onUploadError: (e) => {
      toast.error(`Upload failed: ${e.message}`);
    },
  });

  const resetForm = () => {
    setSelectedFile(null);
    setScreenshotTitle("");
    setScreenshotTags("");
    setLinkTitle("");
    setLinkTags("");
    setLinkUrl("");
    setTaskTitle("");
    setTaskDescription("");
    setTaskScheduledDate("");
  };

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setSelectedFile(e.target.files[0]);
      if (!screenshotTitle)
        setScreenshotTitle(e.target.files[0].name.split(".")[0]);
    }
  };

  const onSave = async () => {
    if (activeTab === "screenshot") {
      if (!selectedFile) return;
      if (!user?.is_pro) {
        toast.error("Pro subscription required to upload screenshots.", {
          action: {
            label: "Upgrade",
            onClick: () => {
              window.location.href = "/upgrade";
            },
          },
        });
        return;
      }
      await startUpload([selectedFile], {
        title: screenshotTitle,
        tags: screenshotTags,
      });
    } else if (activeTab === "link") {
      if (!linkUrl) return;
      setIsSaving(true);
      try {
        let formattedUrl = linkUrl.trim();
        if (formattedUrl && !/^[a-zA-Z]+:\/\//.test(formattedUrl)) {
          formattedUrl = `https://${formattedUrl}`;
        }
        await api.post("/links", {
          title: linkTitle,
          url: formattedUrl,
          tags: linkTags,
        });
        resetForm();
        queryClient.invalidateQueries({ queryKey: ["links"] });
        toast.success("Link saved successfully");
        onSuccess();
      } catch (err: unknown) {
        const errorData = err as {
          response?: { data?: { error?: string; message?: string } };
        };
        const errorMessage =
          errorData.response?.data?.error ||
          errorData.response?.data?.message ||
          "Failed to save link";
        toast.error(errorMessage);
      } finally {
        setIsSaving(false);
      }
    } else {
      if (!taskTitle) return;
      createTaskMutation.mutate(
        {
          title: taskTitle,
          description: taskDescription,
          scheduled_date: taskScheduledDate || null,
        },
        {
          onSuccess: () => {
            resetForm();
            toast.success("Task added to focus board");
            onSuccess();
          },
          onError: () => {
            toast.error("Failed to save task");
          },
        },
      );
    }
  };

  return (
    <aside className="w-80 h-full border-r flex flex-col bg-white max-w-[85vw]">
      <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tighter text-black flex items-center gap-2">
          <LayoutGrid size={24} className="text-[#f06548]" />
          Snapterra
        </h1>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-2 text-zinc-500 hover:text-black"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <SidebarNav pathname={pathname} onClose={onClose} />

        <SidebarForms
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          screenshotTitle={screenshotTitle}
          setScreenshotTitle={setScreenshotTitle}
          screenshotTags={screenshotTags}
          setScreenshotTags={setScreenshotTags}
          linkTitle={linkTitle}
          setLinkTitle={setLinkTitle}
          linkTags={linkTags}
          setLinkTags={setLinkTags}
          linkUrl={linkUrl}
          setLinkUrl={setLinkUrl}
          taskTitle={taskTitle}
          setTaskTitle={setTaskTitle}
          taskDescription={taskDescription}
          setTaskDescription={setTaskDescription}
          taskScheduledDate={taskScheduledDate}
          setTaskScheduledDate={setTaskScheduledDate}
          selectedFile={selectedFile}
          fileInputRef={fileInputRef}
          handleFileChange={handleFileChange}
          onSave={onSave}
          isUploading={isUploading}
          isSaving={isSaving}
          isAnalyzing={isAnalyzing}
          handleAnalyzeLink={handleAnalyzeLink}
          handleAnalyzeScreenshot={handleAnalyzeScreenshot}
          handleAnalyzeTask={handleAnalyzeTask}
          user={user}
        />
      </div>

      <div className="p-4 border-t border-zinc-100 bg-white space-y-2">
        {user && (
          <div className="px-4 py-2">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-0.5">
              Signed in as
            </p>
            <p className="text-xs font-bold text-zinc-900 truncate">
              {user.email}
            </p>
          </div>
        )}
        {user && !user.is_pro && (
          <div className="mx-2 my-1 p-3 bg-linear-to-r from-[#f06548]/10 to-[#f06548]/5 rounded-xl border border-[#f06548]/20 flex flex-col gap-1.5">
            <div className="text-xs font-bold text-black flex items-center gap-1.5">
              <Zap size={14} className="text-[#f06548] fill-[#f06548]" />
              Snapterra Pro
            </div>
            <p className="text-[11px] text-zinc-500 font-medium">
              Upload screenshots and get 10GB storage.
            </p>
            <Link
              href="/upgrade"
              onClick={() => onClose?.()}
              className="w-full text-center py-2 bg-[#f06548] hover:bg-[#e05336] text-white rounded-lg text-xs font-bold transition-colors"
            >
              Upgrade Now
            </Link>
          </div>
        )}
        <Link
          href="/settings"
          onClick={() => onClose?.()}
          className={`flex items-center gap-3 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 ${
            pathname === "/settings"
              ? "bg-zinc-100 text-black shadow-sm"
              : "text-zinc-500 hover:bg-zinc-50 hover:text-black"
          }`}
        >
          <UserIcon
            size={18}
            className={
              pathname === "/settings" ? "text-[#f06548]" : "text-zinc-400"
            }
          />
          <span>Account Settings</span>
        </Link>
        <button
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-zinc-500 hover:text-black hover:bg-zinc-50 rounded-xl transition-all group disabled:opacity-50"
        >
          {logoutMutation.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <LogOut
              size={16}
              className="text-zinc-400 group-hover:text-black"
            />
          )}
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
