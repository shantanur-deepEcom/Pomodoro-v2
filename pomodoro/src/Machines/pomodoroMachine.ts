import { assign, setup, fromPromise, fromObservable } from "xstate";
import axios from "axios";
import { readFiltersFromUrl, writeFiltersToUrl } from "../url";

// Helper to format MySQL datetime
function toMysqlDatetime(ms: number) {
  return new Date(ms).toISOString().slice(0, 19).replace("T", " ");
}

export type TaskRow = {
  id: number;
  task: string | null;
  start_time: string | null;
  end_time: string | null;
};

type PomodoroContext = {
  time: number;
  startTime: number | null;
  endTime: number | null;

  filters: { start: string; end: string };

  tasks: TaskRow[];
  loading: boolean;
  error: string | null;
};

type PomodoroEvent =
  | { type: "SET_TIME"; value: number }
  | { type: "START" }
  | { type: "RESET" }
  | { type: "SAVE_TASK"; task: string }
  | { type: "SET_FILTERS"; start: string; end: string }
  | { type: "URL_CHANGED"; start: string; end: string }
  | { type: "REFRESH_TASKS" };

const pomodoroMachine = setup({
  types: {} as {
    context: PomodoroContext;
    event: PomodoroEvent;
  },

  actors: {
    runTimer: fromPromise<void, { time: number }>(async ({ input }) => {
      await new Promise<void>((res) =>
        setTimeout(res, Math.max(0, input.time) * 60 * 10)
      );
    }),

    saveTask: fromPromise<
      void,
      { task: string; start_time: string; end_time: string }
    >(async ({ input }) => {
      await axios.post("http://localhost:3000/", input);
    }),

    fetchTasks: fromPromise<TaskRow[], { start: string; end: string }>(
      async ({ input }) => {
        const params: Record<string, string> = {};

        if (input.start) params.start = input.start;
        if (input.end) params.end = input.end;

        const res = await axios.get("http://localhost:3000/tasks", { params });

        return res.data as TaskRow[];
      }
    ),

    observeUrl: fromObservable(() => {
      return {
        subscribe(observer) {
          const emit = () => {
            const params = new URLSearchParams(window.location.search);

            observer.next({
              start: params.get("start") ?? "",
              end: params.get("end") ?? "",
            });
          };

          emit();

          window.addEventListener("popstate", emit);

          return {
            unsubscribe() {
              window.removeEventListener("popstate", emit);
            },
          };
        },
      };
    }),
  },
}).createMachine({
  id: "pomodoro",
  initial: "boot",

  context: {
    time: 25,
    startTime: null,
    endTime: null,

    filters: readFiltersFromUrl(),
    tasks: [],
    loading: false,
    error: null,
  },

  states: {
    boot: {
      invoke: {
        src: "observeUrl",

        onSnapshot: {
          actions: ({ event, self }) => {
            const output = event.snapshot.output;

            if (!output) return;

            const { start, end } = output;

            self.send({
              type: "URL_CHANGED",
              start,
              end,
            });
          },
        },
      },

      always: "listLoading",
    },

    listLoading: {
      entry: assign({
        loading: () => true,
        error: () => null,
      }),

      invoke: {
        src: "fetchTasks",

        input: ({ context }) => context.filters,

        onDone: {
          target: "idle",

          actions: assign({
            tasks: ({ event }) => event.output,
            loading: () => false,
          }),
        },

        onError: {
          target: "idle",

          actions: assign({
            loading: () => false,
            error: () => "Failed to load tasks",
          }),
        },
      },
    },

    idle: {
      on: {
        START: {
          target: "running",

          actions: assign({
            startTime: () => Date.now(),
            endTime: () => null,
          }),
        },

        RESET: {
          actions: assign({
            startTime: () => null,
            endTime: () => null,
          }),
        },

        SET_TIME: {
          actions: assign({
            time: ({ event }) => Math.max(0, event.value),
          }),
        },

        SET_FILTERS: {
          actions: [
            assign({
              filters: ({ event }) => ({
                start: event.start,
                end: event.end,
              }),
            }),

            ({ event }) =>
              writeFiltersToUrl({
                start: event.start,
                end: event.end,
              }),
          ],

          target: "listLoading",
        },

        URL_CHANGED: {
          actions: assign({
            filters: ({ event }) => ({
              start: event.start,
              end: event.end,
            }),
          }),

          target: "listLoading",
        },

        REFRESH_TASKS: "listLoading",
      },
    },

    running: {
      invoke: {
        src: "runTimer",

        input: ({ context }) => ({
          time: context.time,
        }),

        onDone: {
          target: "completed",

          actions: assign({
            endTime: () => Date.now(),
          }),
        },
      },

      on: {
        RESET: {
          target: "idle",

          actions: assign({
            startTime: () => null,
            endTime: () => null,
          }),
        },
      },
    },

    completed: {
      on: {
        SAVE_TASK: "saving",

        RESET: {
          target: "idle",

          actions: assign({
            startTime: () => null,
            endTime: () => null,
          }),
        },
      },
    },

    saving: {
      invoke: {
        src: "saveTask",

        input: ({ context, event }) => {
          if (event.type !== "SAVE_TASK")
            throw new Error("Invalid event");

          if (context.startTime == null || context.endTime == null)
            throw new Error("Missing start/end time");

          return {
            task: event.task,
            start_time: toMysqlDatetime(context.startTime),
            end_time: toMysqlDatetime(context.endTime),
          };
        },

        onDone: {
          target: "idle",

          actions: [
            assign({
              startTime: () => null,
              endTime: () => null,
            }),

            ({ self }) => self.send({ type: "REFRESH_TASKS" }),
          ],
        },

        onError: {
          target: "completed",
        },
      },
    },
  },
});

export default pomodoroMachine;