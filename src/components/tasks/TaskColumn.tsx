import React, { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { Plus, Calendar, Loader2 } from "lucide-react";

interface TaskColumnProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onAdd: (title: string, date: string | null) => void;
  showDatePicker: boolean;
  isLoading?: boolean;
  headerExtra?: React.ReactNode;
}

export default function TaskColumn({
  id,
  title,
  icon,
  children,
  onAdd,
  showDatePicker,
  isLoading,
  headerExtra,
}: TaskColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [date, setDate] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || isLoading) return;
    onAdd(newTitle, date || null);
    setNewTitle("");
    setDate("");
    setIsAdding(false);
  };

  return (
    <div
      ref={setNodeRef}
      className={`flex-1 flex flex-col min-w-[320px] bg-white rounded-2xl border transition-all duration-300 shadow-sm overflow-hidden ${
        isOver
          ? "border-[#f06548] ring-4 ring-[#f06548]/5 bg-[#f06548]/5"
          : "border-zinc-100"
      }`}
    >
      <div className="p-5 border-b border-zinc-50 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="font-bold text-xs text-zinc-800 uppercase tracking-widest">
            {title}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {headerExtra}
          {title !== "Done" && (
            <button
              onClick={() => setIsAdding(!isAdding)}
              className={`p-1 rounded-lg transition-colors ${
                isAdding
                  ? "bg-zinc-200 text-zinc-600"
                  : "text-zinc-400 hover:bg-zinc-100"
              }`}
            >
              <Plus size={16} />
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 flex flex-col">
        {isAdding && (
          <form
            onSubmit={handleSubmit}
            className="mb-4 p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3"
          >
            <input
              autoFocus
              placeholder="Task title..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full bg-transparent text-sm font-medium focus:outline-none placeholder:text-zinc-400"
            />
            <div className="flex items-center gap-2">
              {showDatePicker && (
                <div className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-lg px-2 py-1 shrink-0">
                  <Calendar size={12} className="text-[#f06548]" />
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="text-[10px] font-bold focus:outline-none bg-transparent"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-black text-white text-[10px] font-bold py-1.5 rounded-lg hover:bg-zinc-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isLoading && <Loader2 size={12} className="animate-spin" />}
                {isLoading ? "ADDING..." : "ADD TASK"}
              </button>
            </div>
          </form>
        )}
        {children}
      </div>
    </div>
  );
}
