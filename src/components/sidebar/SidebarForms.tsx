import { useState } from "react";
import { toast } from "sonner";
import {
  Image as ImageIcon,
  Link as LinkIcon,
  CheckCircle2,
  FileUp,
  Globe,
  FileText,
  Type,
  Tag,
  Loader2,
  Plus,
  Calendar,
  Sparkles,
} from "lucide-react";

interface SidebarFormsProps {
  activeTab: "screenshot" | "link" | "task";
  setActiveTab: (tab: "screenshot" | "link" | "task") => void;
  screenshotTitle: string;
  setScreenshotTitle: (title: string) => void;
  screenshotTags: string;
  setScreenshotTags: (tags: string) => void;
  linkTitle: string;
  setLinkTitle: (title: string) => void;
  linkTags: string;
  setLinkTags: (tags: string) => void;
  linkUrl: string;
  setLinkUrl: (url: string) => void;
  taskTitle: string;
  setTaskTitle: (title: string) => void;
  taskDescription: string;
  setTaskDescription: (desc: string) => void;
  taskScheduledDate: string;
  setTaskScheduledDate: (date: string) => void;
  selectedFile: File | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: () => Promise<void>;
  isUploading: boolean;
  isSaving: boolean;
  isAnalyzing: boolean;
  handleAnalyzeLink: () => Promise<void>;
  handleAnalyzeScreenshot: (base64Image: string) => Promise<void>;
  handleAnalyzeTask: () => Promise<void>;
  user: { is_pro?: boolean | null } | null | undefined;
}

function resizeImage(file: File, maxWidth = 800, maxHeight = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Could not get canvas context"));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
      resolve(dataUrl);
    };
    img.onerror = (err) => reject(err);
  });
}

export function SidebarForms({
  activeTab,
  setActiveTab,
  screenshotTitle,
  setScreenshotTitle,
  screenshotTags,
  setScreenshotTags,
  linkTitle,
  setLinkTitle,
  linkTags,
  setLinkTags,
  linkUrl,
  setLinkUrl,
  taskTitle,
  setTaskTitle,
  taskDescription,
  setTaskDescription,
  taskScheduledDate,
  setTaskScheduledDate,
  selectedFile,
  fileInputRef,
  handleFileChange,
  onSave,
  isUploading,
  isSaving,
  isAnalyzing,
  handleAnalyzeLink,
  handleAnalyzeScreenshot,
  handleAnalyzeTask,
  user,
}: SidebarFormsProps) {
  const [isResizing, setIsResizing] = useState(false);

  const tabs = [
    { id: "screenshot", icon: ImageIcon, label: "Screenshot" },
    { id: "link", icon: LinkIcon, label: "Link" },
    { id: "task", icon: CheckCircle2, label: "Task" },
  ] as const;

  const onAnalyzeScreenshotClick = async () => {
    if (!selectedFile) return;
    if (!user?.is_pro) {
      toast.error("Pro subscription required to analyze screenshots.", {
        action: {
          label: "Upgrade",
          onClick: () => {
            window.location.href = "/upgrade";
          },
        },
      });
      return;
    }
    setIsResizing(true);
    try {
      const base64Data = await resizeImage(selectedFile);
      await handleAnalyzeScreenshot(base64Data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to process image before analysis");
    } finally {
      setIsResizing(false);
    }
  };

  return (
    <div className="p-6 space-y-8 overflow-y-auto border-t border-zinc-100">
      <div className="space-y-4">
        <div className="flex p-1 bg-zinc-100 rounded-xl border border-zinc-200">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                disabled={isUploading || isSaving || isAnalyzing || isResizing}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-1 text-[11px] font-bold rounded-lg transition-all ${
                  isActive
                    ? "bg-white text-black shadow-sm"
                    : "text-zinc-500 hover:text-zinc-700"
                } disabled:opacity-50`}
              >
                <Icon size={13} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          {activeTab === "screenshot" && (
            <>
              {/* Image selector */}
              <div className="space-y-1">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <FileUp size={14} /> Image File
                  </label>
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={onAnalyzeScreenshotClick}
                      disabled={isAnalyzing || isUploading || isResizing}
                      className="text-xs font-bold text-[#f06548] hover:text-[#e05336] flex items-center gap-1 transition-colors disabled:opacity-50"
                    >
                      {isAnalyzing || isResizing ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <>
                          <Sparkles size={12} className="fill-[#f06548]/10" />
                          AI Auto-fill
                        </>
                      )}
                    </button>
                  )}
                </div>
                <div
                  onClick={() => {
                    if (!isUploading && !isSaving && !isAnalyzing && !isResizing) {
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`w-full px-3 py-4 border-2 border-dashed rounded-lg bg-white border-zinc-200 transition-colors ${
                    isUploading || isSaving || isAnalyzing || isResizing
                      ? "cursor-not-allowed opacity-50"
                      : "cursor-pointer hover:bg-zinc-50"
                  }`}
                >
                  <FileUp size={20} className="text-zinc-400 mb-1 mx-auto" />
                  <span className="text-xs block text-center truncate px-2 text-zinc-500">
                    {selectedFile ? selectedFile.name : "Select an image"}
                  </span>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*"
                    disabled={isUploading || isSaving || isAnalyzing || isResizing}
                  />
                </div>
              </div>

              {/* Title input */}
              <div className="space-y-1">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Type size={14} /> Title
                </label>
                <input
                  type="text"
                  value={screenshotTitle}
                  onChange={(e) => setScreenshotTitle(e.target.value)}
                  placeholder="Enter screenshot title..."
                  disabled={isAnalyzing || isSaving || isUploading || isResizing}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#f06548]/10 focus:border-[#f06548] bg-white text-black placeholder:text-zinc-400 transition-all disabled:opacity-50"
                />
              </div>

              {/* Tags input */}
              <div className="space-y-1">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Tag size={14} /> Tags
                </label>
                <input
                  type="text"
                  value={screenshotTags}
                  onChange={(e) => setScreenshotTags(e.target.value)}
                  placeholder="coding, design, news..."
                  disabled={isAnalyzing || isSaving || isUploading || isResizing}
                  className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-black bg-white text-black placeholder:text-zinc-400 disabled:opacity-50"
                />
              </div>
            </>
          )}

          {activeTab === "link" && (
            <>
              {/* URL Input */}
              <div className="space-y-1">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Globe size={14} /> Website URL
                  </label>
                  {linkUrl && (
                    <button
                      type="button"
                      onClick={handleAnalyzeLink}
                      disabled={isAnalyzing || isSaving}
                      className="text-xs font-bold text-[#f06548] hover:text-[#e05336] flex items-center gap-1 transition-colors disabled:opacity-50"
                    >
                      {isAnalyzing ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <>
                          <Sparkles size={12} className="fill-[#f06548]/10" />
                          AI Auto-fill
                        </>
                      )}
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://example.com"
                  disabled={isAnalyzing || isSaving}
                  className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-black bg-white text-black placeholder:text-zinc-400 disabled:opacity-50"
                />
              </div>

              {/* Title Input */}
              <div className="space-y-1">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Type size={14} /> Title
                </label>
                <input
                  type="text"
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="Enter link title..."
                  disabled={isAnalyzing || isSaving}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#f06548]/10 focus:border-[#f06548] bg-white text-black placeholder:text-zinc-400 transition-all disabled:opacity-50"
                />
              </div>

              {/* Tags Input */}
              <div className="space-y-1">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Tag size={14} /> Tags
                </label>
                <input
                  type="text"
                  value={linkTags}
                  onChange={(e) => setLinkTags(e.target.value)}
                  placeholder="coding, design, news..."
                  disabled={isAnalyzing || isSaving}
                  className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-black bg-white text-black placeholder:text-zinc-400 disabled:opacity-50"
                />
              </div>
            </>
          )}

          {activeTab === "task" && (
            <>
              {/* Task Title (AI button is right here on title) */}
              <div className="space-y-1">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Type size={14} /> Title
                  </label>
                  {taskTitle && (
                    <button
                      type="button"
                      onClick={handleAnalyzeTask}
                      disabled={isAnalyzing || isSaving}
                      className="text-xs font-bold text-[#f06548] hover:text-[#e05336] flex items-center gap-1 transition-colors disabled:opacity-50"
                    >
                      {isAnalyzing ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <>
                          <Sparkles size={12} className="fill-[#f06548]/10" />
                          AI Refine
                        </>
                      )}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Task title..."
                  disabled={isAnalyzing || isSaving}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#f06548]/10 focus:border-[#f06548] bg-white text-black placeholder:text-zinc-400 transition-all disabled:opacity-50"
                />
              </div>

              {/* Description Input */}
              <div className="space-y-1">
                <label className="text-sm font-medium flex items-center gap-2">
                  <FileText size={14} /> Description
                </label>
                <textarea
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Task details..."
                  rows={3}
                  disabled={isAnalyzing || isSaving}
                  className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-black resize-none bg-white text-black placeholder:text-zinc-400 disabled:opacity-50"
                />
              </div>

              {/* Scheduled Date Input */}
              <div className="space-y-1">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Calendar size={14} /> Scheduled Date (Optional)
                </label>
                <input
                  type="date"
                  value={taskScheduledDate}
                  onChange={(e) => setTaskScheduledDate(e.target.value)}
                  disabled={isAnalyzing || isSaving}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#f06548]/10 focus:border-[#f06548] bg-white text-black transition-all disabled:opacity-50"
                />
              </div>
            </>
          )}

          <button
            onClick={onSave}
            disabled={
              isUploading ||
              isSaving ||
              isAnalyzing ||
              isResizing ||
              (activeTab === "screenshot"
                ? !selectedFile
                : activeTab === "link"
                  ? !linkUrl
                  : !taskTitle)
            }
            className="w-full mt-2 flex items-center justify-center gap-2 py-3 bg-[#212529] text-white text-sm font-bold rounded-xl hover:bg-black hover:shadow-lg disabled:bg-zinc-200 disabled:text-zinc-400 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
          >
            {isUploading || isSaving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Plus
                size={16}
                className={isUploading || isSaving ? "" : "text-[#f06548]"}
              />
            )}
            {activeTab === "screenshot"
              ? "Save Screenshot"
              : activeTab === "link"
                ? "Save Link"
                : "Add to Backlog"}
          </button>
        </div>
      </div>
    </div>
  );
}
