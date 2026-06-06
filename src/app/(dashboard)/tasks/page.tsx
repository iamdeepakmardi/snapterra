"use client";

import { useState, useMemo, useCallback, memo } from "react";
import {
  Trash2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCircle2,
  Circle,
  Plus,
  RotateCcw,
  GripVertical,
} from "lucide-react";
import {
  useTasksColumnQuery,
  useBacklogInfiniteQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useReorderTasksMutation,
  Task,
} from "@/hooks/useTasks";
import { toast } from "sonner";
import {
  DndContext,
  DragOverlay,
  rectIntersection,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  useDroppable,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Memoize TaskCard for performance
const MemoizedTaskCard = memo(TaskCard);

export default function TasksPage() {
  const [selectedDoneDate, setSelectedDoneDate] = useState(new Date().toISOString().split("T")[0]);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const backlogQuery = useBacklogInfiniteQuery();
  const todayQuery = useTasksColumnQuery("today");
  const doneQuery = useTasksColumnQuery("done", selectedDoneDate);

  const createTask = useCreateTaskMutation();
  const updateTask = useUpdateTaskMutation();
  const deleteTask = useDeleteTaskMutation();
  const reorderTasks = useReorderTasksMutation();

  const backlogTasks = useMemo(() => 
    backlogQuery.data?.pages.flatMap(page => page.tasks) || []
  , [backlogQuery.data]);

  const todayTasks = useMemo(() => todayQuery.data || [], [todayQuery.data]);
  const doneTasks = useMemo(() => doneQuery.data || [], [doneQuery.data]);

  const allTasks = useMemo(() => [...backlogTasks, ...todayTasks, ...doneTasks], [backlogTasks, todayTasks, doneTasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const findContainer = useCallback((id: string | number) => {
    if (id === "backlog" || id === "today" || id === "done") return id as "backlog" | "today" | "done";
    
    if (todayTasks.some(t => t.id === id)) return "today";
    if (backlogTasks.some(t => t.id === id)) return "backlog";
    if (doneTasks.some(t => t.id === id)) return "done";
    
    return null;
  }, [todayTasks, backlogTasks, doneTasks]);

  const onDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = allTasks.find(t => t.id === active.id);
    if (task) setActiveTask(task);
  };

  const onDragOver = () => {
    // No-op for now, but required by some dnd configurations
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeId = active.id as number;
    const overId = over.id;

    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId);

    if (!activeContainer || !overContainer) return;

    if (activeContainer === overContainer) {
      // Handle reordering within the same column
      let tasksList: Task[] = [];
      if (activeContainer === "backlog") tasksList = backlogTasks;
      else if (activeContainer === "today") tasksList = todayTasks;
      else if (activeContainer === "done") tasksList = doneTasks;

      const oldIndex = tasksList.findIndex(t => t.id === activeId);
      const newIndex = tasksList.findIndex(t => t.id === overId);

      if (oldIndex !== newIndex && oldIndex !== -1 && newIndex !== -1) {
        const reorderedTasks = arrayMove(tasksList, oldIndex, newIndex);
        const orderedIds = reorderedTasks.map(t => t.id);
        reorderTasks.mutate({ column: activeContainer, ids: orderedIds });
      }
      return;
    }

    const task = allTasks.find(t => t.id === activeId);
    if (!task) return;

    if (overContainer === "today") {
      const today = new Date().toISOString().split("T")[0];
      updateTask.mutate({ id: task.id, scheduled_date: today, status: "todo", position: 0 });
    } else if (overContainer === "backlog") {
      updateTask.mutate({ id: task.id, scheduled_date: null, status: "todo", position: 0 });
    } else if (overContainer === "done") {
      updateTask.mutate({ id: task.id, status: "done", position: 0 });
    }
  };

  const handleCreate = useCallback(async (title: string, scheduled_date: string | null) => {
    try {
      await createTask.mutateAsync({ title, scheduled_date });
      toast.success("Task created");
    } catch {
      toast.error("Failed to create task");
    }
  }, [createTask]);

  const handleDelete = useCallback((id: number) => {
    deleteTask.mutate(id);
  }, [deleteTask]);

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden w-full h-full select-none">
      <header className="h-16 border-b border-zinc-100 flex items-center justify-between px-8 bg-white shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="font-bold text-black text-lg tracking-tight">Focus Board</h2>
        </div>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={rectIntersection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
      >
        <section className="flex-1 overflow-x-auto p-6 bg-zinc-50/50">
          <div className="flex gap-6 h-full min-w-[1000px]">
            {/* BACKLOG COLUMN */}
            <TaskColumn
              id="backlog"
              title="Backlog"
              icon={<Circle className="text-zinc-400" size={16} />}
              onAdd={handleCreate}
              showDatePicker={true}
              isLoading={createTask.isPending}
            >
              <SortableContext items={backlogTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-3 min-h-[150px]">
                  {backlogTasks.map((task) => (
                    <SortableTaskCard
                      key={task.id}
                      task={task}
                      onDelete={() => handleDelete(task.id)}
                    />
                  ))}
                  {backlogQuery.hasNextPage && (
                    <button
                      onClick={() => backlogQuery.fetchNextPage()}
                      className="w-full py-2 text-[10px] font-bold text-zinc-400 hover:text-zinc-900 transition-colors"
                    >
                      {backlogQuery.isFetchingNextPage ? "LOADING..." : "LOAD MORE"}
                    </button>
                  )}
                  {backlogTasks.length === 0 && !backlogQuery.isLoading && <EmptyState />}
                </div>
              </SortableContext>
            </TaskColumn>

            {/* TODAY COLUMN */}
            <TaskColumn
              id="today"
              title="Today"
              icon={<Calendar className="text-[#f06548]" size={16} />}
              onAdd={(title) => handleCreate(title, new Date().toISOString().split("T")[0])}
              showDatePicker={false}
              isLoading={createTask.isPending}
            >
              <SortableContext items={todayTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-3 min-h-[150px]">
                  {todayTasks.map((task) => (
                    <SortableTaskCard
                      key={task.id}
                      task={task}
                      onDelete={() => handleDelete(task.id)}
                      actions={
                        <button
                          onClick={() => updateTask.mutate({ id: task.id, status: "done" })}
                          className="p-1.5 text-zinc-300 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      }
                    />
                  ))}
                  {todayTasks.length === 0 && !todayQuery.isLoading && <EmptyState text="Clear for today!" />}
                </div>
              </SortableContext>
            </TaskColumn>

            {/* DONE COLUMN */}
            <TaskColumn
              id="done"
              title="Done"
              icon={<CheckCircle2 className="text-green-500" size={16} />}
              onAdd={() => {}}
              showDatePicker={false}
              headerExtra={
                <div className="flex items-center gap-1 bg-white border border-zinc-200 rounded-lg p-0.5">
                  <button onClick={() => {
                    const date = new Date(selectedDoneDate);
                    date.setDate(date.getDate() - 1);
                    setSelectedDoneDate(date.toISOString().split("T")[0]);
                  }} className="p-1 hover:bg-zinc-100 rounded text-zinc-500"><ChevronLeft size={14} /></button>
                  <span className="text-[10px] font-bold text-zinc-600 px-1 min-w-[80px] text-center">
                    {selectedDoneDate === new Date().toISOString().split("T")[0] ? "TODAY" : selectedDoneDate}
                  </span>
                  <button onClick={() => {
                    const date = new Date(selectedDoneDate);
                    date.setDate(date.getDate() + 1);
                    setSelectedDoneDate(date.toISOString().split("T")[0]);
                  }} className="p-1 hover:bg-zinc-100 rounded text-zinc-500"><ChevronRight size={14} /></button>
                </div>
              }
            >
              <SortableContext items={doneTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-3 min-h-[150px]">
                  {doneTasks.map((task) => (
                    <SortableTaskCard
                      key={task.id}
                      task={task}
                      onDelete={() => handleDelete(task.id)}
                      actions={
                        <button
                          onClick={() => updateTask.mutate({ id: task.id, status: "todo", scheduled_date: null })}
                          className="p-1.5 text-zinc-300 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                        >
                          <RotateCcw size={14} />
                        </button>
                      }
                    />
                  ))}
                  {doneTasks.length === 0 && !doneQuery.isLoading && <EmptyState text="Nothing completed yet" />}
                </div>
              </SortableContext>
            </TaskColumn>
          </div>
        </section>

        <DragOverlay dropAnimation={null}>
          {activeTask ? (
            <div className="w-[300px] shadow-2xl scale-105 opacity-90 pointer-events-none">
              <MemoizedTaskCard task={activeTask} onDelete={() => {}} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function TaskColumn({ id, title, icon, children, onAdd, showDatePicker, isLoading, headerExtra }: { id: string; title: string; icon: React.ReactNode; children: React.ReactNode; onAdd: (title: string, date: string | null) => void; showDatePicker: boolean; isLoading?: boolean; headerExtra?: React.ReactNode }) {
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
    <div ref={setNodeRef} className={`flex-1 flex flex-col min-w-[320px] bg-white rounded-2xl border transition-all duration-300 shadow-sm overflow-hidden ${isOver ? "border-[#f06548] ring-4 ring-[#f06548]/5 bg-[#f06548]/5" : "border-zinc-100"}`}>
      <div className="p-5 border-b border-zinc-50 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="font-bold text-xs text-zinc-800 uppercase tracking-widest">{title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {headerExtra}
          {title !== "Done" && (
            <button 
              onClick={() => setIsAdding(!isAdding)}
              className={`p-1 rounded-lg transition-colors ${isAdding ? "bg-zinc-200 text-zinc-600" : "text-zinc-400 hover:bg-zinc-100"}`}
            >
              <Plus size={16} />
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 flex flex-col">
        {isAdding && (
          <form onSubmit={handleSubmit} className="mb-4 p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3">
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

function SortableTaskCard(props: { task: Task; onDelete: () => void; actions?: React.ReactNode }) {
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

function TaskCard({ task, onDelete, actions, dragHandleProps }: { task: Task; onDelete: () => void; actions?: React.ReactNode; dragHandleProps?: Record<string, unknown> }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="group bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm hover:border-[#f06548]/50 hover:shadow-xl hover:shadow-[#f06548]/5 transition-all duration-300 relative overflow-hidden">
      <div className="flex items-start gap-3">
        <div {...dragHandleProps} className="mt-1 cursor-grab active:cursor-grabbing text-zinc-300 hover:text-[#f06548] transition-colors shrink-0">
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
              {task.description || <span className="italic opacity-50 text-[10px]">No description</span>}
            </p>
          )}

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-50">
            {task.scheduled_date ? (
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#f06548] bg-[#f06548]/5 px-2 py-0.5 rounded-full">
                <Calendar size={10} />
                {new Date(task.scheduled_date).toLocaleDateString()}
              </div>
            ) : (
              <div className="text-[10px] font-medium text-zinc-400 italic">Unscheduled</div>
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

function EmptyState({ text = "No tasks found" }: { text?: string }) {
  return (
    <div className="py-12 flex flex-col items-center justify-center text-center">
      <div className="w-12 h-12 bg-zinc-50 rounded-full flex items-center justify-center mb-3">
        <Loader2 size={20} className="text-zinc-200" />
      </div>
      <p className="text-[11px] font-medium text-zinc-400 italic">{text}</p>
    </div>
  );
}
