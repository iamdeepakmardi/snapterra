import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import api from "@/lib/axios";

export interface Task {
  id: number;
  user_id: number;
  title: string;
  description: string | null;
  status: string;
  scheduled_date: string | null;
  completed_at: string | null;
  position: number;
  created_at: string;
}

export interface BacklogPage {
  tasks: Task[];
  nextCursor?: number | null;
}

export interface BacklogInfiniteData {
  pages: BacklogPage[];
  pageParams: number[];
}

export const useTasksColumnQuery = (
  column: "backlog" | "today" | "done",
  date?: string,
) => {
  return useQuery<Task[]>({
    queryKey: ["tasks", column, date],
    queryFn: async () => {
      const params: { column: string; date?: string } = { column };
      if (date) params.date = date;
      const { data } = await api.get("/tasks", { params });
      return data;
    },
    refetchOnWindowFocus: false,
    staleTime: 5000, // Keep data fresh for 5 seconds to reduce jitter
  });
};

export const useBacklogInfiniteQuery = () => {
  return useInfiniteQuery({
    queryKey: ["tasks", "backlog"],
    queryFn: async ({ pageParam = 0 }) => {
      const { data } = await api.get("/tasks", {
        params: { column: "backlog", cursor: pageParam },
      });
      return data;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 5000,
  });
};

export const useCreateTaskMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newTask: {
      title: string;
      description?: string;
      scheduled_date?: string | null;
    }) => {
      const { data } = await api.post("/tasks", newTask);
      return data;
    },
    onMutate: async (newTask) => {
      await queryClient.cancelQueries({ queryKey: ["tasks"] });
      const previousTasks = queryClient.getQueryData(["tasks"]);

      // Optimistically add to Today if date matches
      const todayStr = new Date().toISOString().split("T")[0];
      if (
        newTask.scheduled_date &&
        newTask.scheduled_date.startsWith(todayStr)
      ) {
        queryClient.setQueryData<Task[]>(["tasks", "today"], (old) => [
          {
            id: -Date.now(), // Temporary ID
            description: newTask.description || null,
            status: "todo",
            created_at: new Date().toISOString(),
            ...newTask,
          } as Task,
          ...(old || []),
        ]);
      } else if (!newTask.scheduled_date) {
        queryClient.setQueriesData(
          { queryKey: ["tasks", "backlog"] },
          (old: BacklogInfiniteData | undefined) => {
            if (!old) return old;
            const firstPage = old.pages[0];
            const newPages = [...old.pages];
            newPages[0] = {
              ...firstPage,
              tasks: [
                {
                  id: -Date.now(),
                  status: "todo",
                  created_at: new Date().toISOString(),
                  ...newTask,
                } as Task,
                ...firstPage.tasks,
              ],
            };
            return { ...old, pages: newPages };
          },
        );
      }

      return { previousTasks };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
};

export const useUpdateTaskMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Task> & { id: number }) => {
      const { data } = await api.patch(`/tasks/${id}`, updates);
      return data;
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ["tasks"] });
      const previousState = queryClient
        .getQueryCache()
        .findAll({ queryKey: ["tasks"] });

      // Find the task across all caches
      const todayTasks = queryClient.getQueryData<Task[]>(["tasks", "today"]);
      const backlogData = queryClient.getQueryData<BacklogInfiniteData>([
        "tasks",
        "backlog",
      ]);

      const taskToMove =
        todayTasks?.find((t) => t.id === variables.id) ||
        backlogData?.pages
          .flatMap((p: BacklogPage) => p.tasks)
          .find((t: Task) => t.id === variables.id);

      if (taskToMove) {
        const updatedTask = { ...taskToMove, ...variables };

        // 1. Remove from all sources
        queryClient.setQueryData<Task[]>(["tasks", "today"], (old) =>
          old?.filter((t) => t.id !== variables.id),
        );
        queryClient.setQueriesData(
          { queryKey: ["tasks", "backlog"] },
          (old: BacklogInfiniteData | undefined) => {
            if (!old) return old;
            return {
              ...old,
              pages: old.pages.map((p: BacklogPage) => ({
                ...p,
                tasks: p.tasks.filter((t: Task) => t.id !== variables.id),
              })),
            };
          },
        );
        queryClient.setQueriesData(
          { queryKey: ["tasks", "done"] },
          (old: Task[] | undefined) =>
            Array.isArray(old) ? old.filter((t) => t.id !== variables.id) : old,
        );

        // 2. Add to destination
        const todayStr = new Date().toISOString().split("T")[0];
        if (updatedTask.status === "done") {
          queryClient.setQueriesData(
            { queryKey: ["tasks", "done"] },
            (old: Task[] | undefined) =>
              Array.isArray(old) ? [updatedTask, ...old] : [updatedTask],
          );
        } else if (
          updatedTask.scheduled_date &&
          updatedTask.scheduled_date.startsWith(todayStr)
        ) {
          queryClient.setQueryData<Task[]>(["tasks", "today"], (old) => [
            updatedTask,
            ...(old || []),
          ]);
        } else {
          queryClient.setQueriesData(
            { queryKey: ["tasks", "backlog"] },
            (old: BacklogInfiniteData | undefined) => {
              if (!old) return old;
              const newPages = [...old.pages];
              newPages[0] = {
                ...newPages[0],
                tasks: [updatedTask, ...newPages[0].tasks],
              };
              return { ...old, pages: newPages };
            },
          );
        }
      }

      return { previousState };
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
};

export const useDeleteTaskMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/tasks/${id}`);
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["tasks"] });
      queryClient.setQueryData<Task[]>(["tasks", "today"], (old) =>
        old?.filter((t) => t.id !== id),
      );
      queryClient.setQueriesData(
        { queryKey: ["tasks", "backlog"] },
        (old: BacklogInfiniteData | undefined) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((page: BacklogPage) => ({
              ...page,
              tasks: page.tasks.filter((t: Task) => t.id !== id),
            })),
          };
        },
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
};

export const useReorderTasksMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      ids,
    }: {
      column: "backlog" | "today" | "done";
      ids: number[];
    }) => {
      const { data } = await api.patch("/tasks/reorder", { ids });
      return data;
    },
    onMutate: async ({ column, ids }) => {
      await queryClient.cancelQueries({ queryKey: ["tasks"] });
      const previousState = queryClient
        .getQueryCache()
        .findAll({ queryKey: ["tasks"] });

      if (column === "today") {
        queryClient.setQueryData<Task[]>(["tasks", "today"], (old) => {
          if (!old) return [];
          const taskMap = new Map(old.map((t) => [t.id, t]));
          return ids.map((id) => taskMap.get(id)).filter(Boolean) as Task[];
        });
      } else if (column === "done") {
        queryClient.setQueriesData(
          { queryKey: ["tasks", "done"] },
          (old: Task[] | undefined) => {
            if (!old) return [];
            const taskMap = new Map(old.map((t) => [t.id, t]));
            return ids.map((id) => taskMap.get(id)).filter(Boolean) as Task[];
          },
        );
      } else if (column === "backlog") {
        queryClient.setQueriesData(
          { queryKey: ["tasks", "backlog"] },
          (old: BacklogInfiniteData | undefined) => {
            if (!old) return old;
            const allBacklog = old.pages.flatMap((p) => p.tasks);
            const taskMap = new Map(allBacklog.map((t) => [t.id, t]));
            const reordered = ids
              .map((id) => taskMap.get(id))
              .filter(Boolean) as Task[];

            let taskIndex = 0;
            const newPages = old.pages.map((page) => {
              const pageTasks = reordered.slice(
                taskIndex,
                taskIndex + page.tasks.length,
              );
              taskIndex += page.tasks.length;
              return { ...page, tasks: pageTasks };
            });

            return { ...old, pages: newPages };
          },
        );
      }

      return { previousState };
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
};
