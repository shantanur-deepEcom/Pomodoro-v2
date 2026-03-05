import {
  buildRootComponent,
  createXStateTreeMachine,
} from "@koordinates/xstate-tree";

import pomodoroMachine from "./Machines/pomodoroMachine";
import AppUI from "./App";

const pomodoroTree = createXStateTreeMachine(pomodoroMachine, {
  selectors({ ctx, inState }) {
    return {
      time: ctx.time,
      isCompleted: inState("completed"),

      // ✅ new: list + filters (from machine context)
      filters: ctx.filters,
      tasks: ctx.tasks,
      loading: ctx.loading,
      error: ctx.error,
    };
  },

  actions({ send }) {
    return {
      handleStart: () => send({ type: "START" }),
      handleReset: () => send({ type: "RESET" }),
      handleSetTime: (value: number) => send({ type: "SET_TIME", value }),

      handleSave: (task: string) =>
        send({ type: "SAVE_TASK", task: task.trim() }),

      // ✅ new: set filters (updates URL + refetch)
      setFilters: (start: string, end: string) =>
        send({ type: "SET_FILTERS", start, end }),
    };
  },

  View({ selectors, actions }) {
    return (
      <AppUI
        time={selectors.time}
        isCompleted={selectors.isCompleted}
        setTime={actions.handleSetTime}
        handleStart={actions.handleStart}
        handleReset={actions.handleReset}
        handleSave={actions.handleSave}
        // ✅ new props App.tsx expects
        filters={selectors.filters}
        setFilters={actions.setFilters}
        tasks={selectors.tasks}
        loading={selectors.loading}
        error={selectors.error}
      />
    );
  },
});

export const Tree = buildRootComponent({ machine: pomodoroTree });