"use client";

import { useState, useMemo, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCircle2,
  Circle,
  RotateCcw,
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
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import TaskColumn from "@/components/tasks/TaskColumn";
import {
  SortableTaskCard,
  MemoizedTaskCard,
} from "@/components/tasks/TaskCard";
import EmptyState from "@/components/tasks/EmptyState";

export default function TasksPage() {
  const [selectedDoneDate, setSelectedDoneDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const backlogQuery = useBacklogInfiniteQuery();
  const todayQuery = useTasksColumnQuery("today");
  const doneQuery = useTasksColumnQuery("done", selectedDoneDate);

  const createTask = useCreateTaskMutation();
  const updateTask = useUpdateTaskMutation();
  const deleteTask = useDeleteTaskMutation();
  const reorderTasks = useReorderTasksMutation();

  const backlogTasks = useMemo(
    () => backlogQuery.data?.pages.flatMap((page) => page.tasks) || [],
    [backlogQuery.data],
  );

  const todayTasks = useMemo(() => todayQuery.data || [], [todayQuery.data]);
  const doneTasks = useMemo(() => doneQuery.data || [], [doneQuery.data]);

  const allTasks = useMemo(
    () => [...backlogTasks, ...todayTasks, ...doneTasks],
    [backlogTasks, todayTasks, doneTasks],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const findContainer = useCallback(
    (id: string | number) => {
      if (id === "backlog" || id === "today" || id === "done")
        return id as "backlog" | "today" | "done";

      if (todayTasks.some((t) => t.id === id)) return "today";
      if (backlogTasks.some((t) => t.id === id)) return "backlog";
      if (doneTasks.some((t) => t.id === id)) return "done";

      return null;
    },
    [todayTasks, backlogTasks, doneTasks],
  );

  const onDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = allTasks.find((t) => t.id === active.id);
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

      const oldIndex = tasksList.findIndex((t) => t.id === activeId);
      const newIndex = tasksList.findIndex((t) => t.id === overId);

      if (oldIndex !== newIndex && oldIndex !== -1 && newIndex !== -1) {
        const reorderedTasks = arrayMove(tasksList, oldIndex, newIndex);
        const orderedIds = reorderedTasks.map((t) => t.id);
        reorderTasks.mutate({ column: activeContainer, ids: orderedIds });
      }
      return;
    }

    const task = allTasks.find((t) => t.id === activeId);
    if (!task) return;

    if (overContainer === "today") {
      const today = new Date().toISOString().split("T")[0];
      updateTask.mutate({
        id: task.id,
        scheduled_date: today,
        status: "todo",
        position: 0,
      });
    } else if (overContainer === "backlog") {
      updateTask.mutate({
        id: task.id,
        scheduled_date: null,
        status: "todo",
        position: 0,
      });
    } else if (overContainer === "done") {
      updateTask.mutate({ id: task.id, status: "done", position: 0 });
    }
  };

  const handleCreate = useCallback(
    async (title: string, scheduled_date: string | null) => {
      try {
        await createTask.mutateAsync({ title, scheduled_date });
        toast.success("Task created");
      } catch {
        toast.error("Failed to create task");
      }
    },
    [createTask],
  );

  const handleDelete = useCallback(
    (id: number) => {
      deleteTask.mutate(id);
    },
    [deleteTask],
  );

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden w-full h-full select-none">
      <header className="h-16 border-b border-zinc-100 flex items-center justify-between px-8 bg-white shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="font-bold text-black text-lg tracking-tight">
            Focus Board
          </h2>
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
              <SortableContext
                items={backlogTasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
              >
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
                      {backlogQuery.isFetchingNextPage
                        ? "LOADING..."
                        : "LOAD MORE"}
                    </button>
                  )}
                  {backlogTasks.length === 0 && !backlogQuery.isLoading && (
                    <EmptyState />
                  )}
                </div>
              </SortableContext>
            </TaskColumn>

            {/* TODAY COLUMN */}
            <TaskColumn
              id="today"
              title="Today"
              icon={<Calendar className="text-[#f06548]" size={16} />}
              onAdd={(title) =>
                handleCreate(title, new Date().toISOString().split("T")[0])
              }
              showDatePicker={false}
              isLoading={createTask.isPending}
            >
              <SortableContext
                items={todayTasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3 min-h-[150px]">
                  {todayTasks.map((task) => (
                    <SortableTaskCard
                      key={task.id}
                      task={task}
                      onDelete={() => handleDelete(task.id)}
                      actions={
                        <button
                          onClick={() =>
                            updateTask.mutate({ id: task.id, status: "done" })
                          }
                          className="p-1.5 text-zinc-300 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      }
                    />
                  ))}
                  {todayTasks.length === 0 && !todayQuery.isLoading && (
                    <EmptyState text="Clear for today!" />
                  )}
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
                  <button
                    onClick={() => {
                      const date = new Date(selectedDoneDate);
                      date.setDate(date.getDate() - 1);
                      setSelectedDoneDate(date.toISOString().split("T")[0]);
                    }}
                    className="p-1 hover:bg-zinc-100 rounded text-zinc-500"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="text-[10px] font-bold text-zinc-600 px-1 min-w-[80px] text-center">
                    {selectedDoneDate === new Date().toISOString().split("T")[0]
                      ? "TODAY"
                      : selectedDoneDate}
                  </span>
                  <button
                    onClick={() => {
                      const date = new Date(selectedDoneDate);
                      date.setDate(date.getDate() + 1);
                      setSelectedDoneDate(date.toISOString().split("T")[0]);
                    }}
                    className="p-1 hover:bg-zinc-100 rounded text-zinc-500"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              }
            >
              <SortableContext
                items={doneTasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3 min-h-[150px]">
                  {doneTasks.map((task) => (
                    <SortableTaskCard
                      key={task.id}
                      task={task}
                      onDelete={() => handleDelete(task.id)}
                      actions={
                        <button
                          onClick={() =>
                            updateTask.mutate({
                              id: task.id,
                              status: "todo",
                              scheduled_date: null,
                            })
                          }
                          className="p-1.5 text-zinc-300 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                        >
                          <RotateCcw size={14} />
                        </button>
                      }
                    />
                  ))}
                  {doneTasks.length === 0 && !doneQuery.isLoading && (
                    <EmptyState text="Nothing completed yet" />
                  )}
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
