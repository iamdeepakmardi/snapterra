import { useState, memo } from "react";
import { Trash2, Calendar, GripVertical } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Task } from "@/hooks/useTasks";

interface TaskCardProps {
  task: Task;
  onDelete: () => void;
  actions?: React.ReactNode;
  dragHandleProps?: Record<string, unknown>;
}

export function TaskCard({
  task,
  onDelete,
  actions,
  dragHandleProps,
}: TaskCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="group bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm hover:border-[#f06548]/50 hover:shadow-xl hover:shadow-[#f06548]/5 transition-all duration-300 relative overflow-hidden">
      <div className="flex items-start gap-3">
        <div
          {...dragHandleProps}
          className="mt-1 cursor-grab active:cursor-grabbing text-zinc-300 hover:text-[#f06548] transition-colors shrink-0"
        >
          <GripVertical size={16} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start gap-2">
            <h4
              className={`text-sm font-semibold leading-tight break-words cursor-pointer ${task.status === "done" ? "text-zinc-400 line-through" : "text-zinc-900"}`}
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {task.title}
            </h4>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              {actions}
              <button
                onClick={onDelete}
                className="p-1.5 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          {(task.description || isExpanded) && (
            <p
              onClick={() => setIsExpanded(!isExpanded)}
              className={`text-xs text-zinc-500 mt-2 leading-relaxed cursor-pointer ${isExpanded ? "" : "line-clamp-2"}`}
            >
              {task.description || (
                <span className="italic opacity-50 text-[10px]">
                  No description
                </span>
              )}
            </p>
          )}

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-50">
            {task.scheduled_date ? (
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#f06548] bg-[#f06548]/5 px-2 py-0.5 rounded-full">
                <Calendar size={10} />
                {new Date(task.scheduled_date).toLocaleDateString()}
              </div>
            ) : (
              <div className="text-[10px] font-medium text-zinc-400 italic">
                Unscheduled
              </div>
            )}
            <div className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">
              {new Date(task.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const MemoizedTaskCard = memo(TaskCard);

interface SortableTaskCardProps {
  task: Task;
  onDelete: () => void;
  actions?: React.ReactNode;
}

export function SortableTaskCard(props: SortableTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.task.id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 50 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <MemoizedTaskCard {...props} dragHandleProps={listeners} />
    </div>
  );
}
