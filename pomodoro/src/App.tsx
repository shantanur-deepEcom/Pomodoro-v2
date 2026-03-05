import "./App.css";
import { useEffect, useState } from "react";

type TaskRow = {
  id: number;
  task: string | null;
  start_time: string | null;
  end_time: string | null;
};

type Props = {
  time: number;
  isCompleted: boolean;
  setTime: (value: number) => void;
  handleStart: () => void;
  handleReset: () => void;
  handleSave: (task: string) => void;

  // ✅ filtering + list
  filters: { start: string; end: string };
  setFilters: (start: string, end: string) => void;
  tasks: TaskRow[];
  loading: boolean;
  error: string | null;
};

function App({
  time,
  isCompleted,
  setTime,
  handleStart,
  handleReset,
  handleSave,
  filters,
  setFilters,
  tasks,
  loading,
  error,
}: Props) {
  const [taskText, setTaskText] = useState("");

  // filter inputs (controlled)
  const [start, setStart] = useState(filters.start);
  const [end, setEnd] = useState(filters.end);

  // ✅ if URL changes (back/forward), machine updates filters, sync inputs
  useEffect(() => {
    setStart(filters.start);
    setEnd(filters.end);
  }, [filters.start, filters.end]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const t = taskText.trim();
    if (!t) return;

    handleSave(t);
    setTaskText("");
  }

  return (
    <div style={{ padding: 20, maxWidth: 520 }}>
      <h2>Pomodoro</h2>

      <input
        type="number"
        value={time}
        onChange={(e) => setTime(Number(e.target.value))}
        style={{ width: "100%", padding: 8 }}
      />

      <br />
      <br />

      <button onClick={handleStart}>Start</button>
      <button onClick={handleReset} style={{ marginLeft: 8 }}>
        Reset
      </button>

      <p>Completed: {String(isCompleted)}</p>

      {isCompleted && (
        <form onSubmit={handleSubmit} style={{ marginBottom: 16 }}>
          <input
            placeholder="Task name"
            value={taskText}
            onChange={(e) => setTaskText(e.target.value)}
          />
          <button type="submit" style={{ marginLeft: 8 }}>
            Save
          </button>
        </form>
      )}

      <hr />

      <h3>Filter (stored in URL)</h3>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          type="date"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
        <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        <button onClick={() => setFilters(start, end)}>Apply</button>
        <button onClick={() => setFilters("", "")}>Clear</button>
      </div>

      <div style={{ marginTop: 12 }}>
        {loading && <p>Loading...</p>}
        {error && <p style={{ color: "red" }}>{error}</p>}
      </div>

      <h3>Tasks</h3>
      <ul style={{ paddingLeft: 16 }}>
        {tasks.map((t) => (
          <li key={t.id} style={{ marginBottom: 10 }}>
            <b>{t.task ?? "(no task)"}</b>
            <div>Start: {t.start_time}</div>
            <div>End: {t.end_time}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;