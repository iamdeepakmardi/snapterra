import { Loader2 } from "lucide-react";

interface EmptyStateProps {
  text?: string;
}

export default function EmptyState({
  text = "No tasks found",
}: EmptyStateProps) {
  return (
    <div className="py-12 flex flex-col items-center justify-center text-center">
      <div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mb-3">
        <Loader2 size={20} className="text-zinc-200" />
      </div>
      <p className="text-[11px] font-medium text-zinc-400 italic">{text}</p>
    </div>
  );
}
