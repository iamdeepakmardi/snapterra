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
} from "lucide-react";

interface SidebarFormsProps {
  activeTab: "screenshot" | "link" | "task";
  setActiveTab: (tab: "screenshot" | "link" | "task") => void;
  title: string;
  setTitle: (title: string) => void;
  tags: string;
  setTags: (tags: string) => void;
  url: string;
  setUrl: (url: string) => void;
  description: string;
  setDescription: (desc: string) => void;
  scheduledDate: string;
  setScheduledDate: (date: string) => void;
  selectedFile: File | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: () => Promise<void>;
  isUploading: boolean;
  isSaving: boolean;
}

export function SidebarForms({
  activeTab,
  setActiveTab,
  title,
  setTitle,
  tags,
  setTags,
  url,
  setUrl,
  description,
  setDescription,
  scheduledDate,
  setScheduledDate,
  selectedFile,
  fileInputRef,
  handleFileChange,
  onSave,
  isUploading,
  isSaving,
}: SidebarFormsProps) {
  const tabs = [
    { id: "screenshot", icon: ImageIcon, label: "Screenshot" },
    { id: "link", icon: LinkIcon, label: "Link" },
    { id: "task", icon: CheckCircle2, label: "Focus" },
  ] as const;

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
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-all ${
                  isActive
                    ? "bg-white text-black shadow-sm"
                    : "text-zinc-500 hover:text-zinc-700"
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          {activeTab === "screenshot" && (
            <div className="space-y-1">
              <label className="text-sm font-medium flex items-center gap-2">
                <FileUp size={14} /> Image File
              </label>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full px-3 py-4 border-2 border-dashed rounded-lg bg-white border-zinc-200 cursor-pointer hover:bg-zinc-50 transition-colors"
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
                />
              </div>
            </div>
          )}

          {activeTab === "link" && (
            <div className="space-y-1">
              <label className="text-sm font-medium flex items-center gap-2">
                <Globe size={14} /> Website URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-black bg-white text-black placeholder:text-zinc-400"
              />
            </div>
          )}

          {activeTab === "task" && (
            <>
              <div className="space-y-1">
                <label className="text-sm font-medium flex items-center gap-2">
                  <FileText size={14} /> Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Task details..."
                  rows={3}
                  className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-black resize-none bg-white text-black placeholder:text-zinc-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Calendar size={14} /> Scheduled Date (Optional)
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#f06548]/10 focus:border-[#f06548] bg-white text-black transition-all"
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label className="text-sm font-medium flex items-center gap-2">
              <Type size={14} /> Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                activeTab === "task" ? "Task title..." : "Enter title..."
              }
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#f06548]/10 focus:border-[#f06548] bg-white text-black placeholder:text-zinc-400 transition-all"
            />
          </div>

          {activeTab !== "task" && (
            <div className="space-y-1">
              <label className="text-sm font-medium flex items-center gap-2">
                <Tag size={14} /> Tags
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="coding, design, news..."
                className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-black bg-white text-black placeholder:text-zinc-400"
              />
            </div>
          )}

          <button
            onClick={onSave}
            disabled={
              isUploading ||
              isSaving ||
              (activeTab === "screenshot"
                ? !selectedFile
                : activeTab === "link"
                  ? !url
                  : !title)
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
