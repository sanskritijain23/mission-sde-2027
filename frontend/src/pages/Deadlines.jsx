import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Plus, Pencil, Trash2, X } from "lucide-react";

import PageState from "../components/PageState";
import { useApiView } from "../hooks/useApiView";
import {
  createDeadline,
  deleteDeadline,
  fetchDeadlinesView,
  updateDeadline,
} from "../services/dataService";

const FIELD_CLASS =
  "rounded-lg border border-zinc-200 bg-white/70 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5";
const EMPTY_FORM = { title: "", date: "", category: "", type: "goal", priority: "medium" };

export default function Deadlines() {
  const { data, status, error, refetch } = useApiView(fetchDeadlinesView);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <DeadlinesContent data={data} refetch={refetch} />}
    </PageState>
  );
}

function DeadlinesContent({ data, refetch }) {
  const deadlines = Array.isArray(data.deadlines) ? data.deadlines : [];
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const save = async (payload, id) => {
    setError("");
    try {
      if (id) await updateDeadline(id, payload);
      else await createDeadline(payload);
      setEditing(null);
      await refetch();
    } catch (err) {
      setError(err.message || "Deadline could not be saved.");
    }
  };

  const remove = async (deadline) => {
    if (!window.confirm(`Delete "${deadline.title}"?`)) return;
    setError("");
    try {
      await deleteDeadline(deadline.id);
      await refetch();
    } catch (err) {
      setError(err.message || "Deadline could not be deleted.");
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <section className="glass-card gradient-border p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <CalendarDays className="h-8 w-8 text-emerald-500" />
            <div>
              <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Deadlines</h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Manage the goals, exams, and dates that shape your preparation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditing({})}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" />
            Add Deadline
          </button>
        </div>
      </section>

      {error && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{error}</p>}

      {editing && (
        <DeadlineForm
          deadline={editing.id ? editing : null}
          onCancel={() => setEditing(null)}
          onSave={save}
        />
      )}

      {deadlines.length === 0 ? (
        <section className="glass-card p-8 text-center">
          <CalendarDays className="mx-auto h-8 w-8 text-emerald-500" />
          <h2 className="mt-3 text-xl font-bold text-zinc-900 dark:text-white">No deadlines yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
            Add a target date when you want it to appear here and on your dashboard.
          </p>
          <button
            type="button"
            onClick={() => setEditing({})}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" />
            Add Deadline
          </button>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {deadlines.map((deadline, index) => (
            <motion.div
              key={deadline.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="glass-card p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold text-zinc-900 dark:text-white">{deadline.title}</h2>
                  <p className="mt-1 text-sm text-zinc-500">{deadline.category}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setEditing(deadline)} className="rounded-lg p-2 text-zinc-400 hover:bg-emerald-500/10 hover:text-emerald-500" aria-label="Edit deadline">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => remove(deadline)} className="rounded-lg p-2 text-zinc-400 hover:bg-red-500/10 hover:text-red-500" aria-label="Delete deadline">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                <span>{deadline.date}</span>
                <span className="badge bg-cyan-500/10 text-cyan-500">{deadline.type}</span>
                <span
                  className={`badge ${
                    deadline.priority === "high"
                      ? "bg-red-500/10 text-red-500"
                      : deadline.priority === "low"
                      ? "bg-zinc-500/10 text-zinc-400"
                      : "bg-amber-500/10 text-amber-500"
                  }`}
                >
                  {deadline.priority}
                </span>
                <span className="text-zinc-500">{deadline.daysRemaining} days</span>
              </div>
            </motion.div>
          ))}
        </section>
      )}
    </motion.div>
  );
}

function DeadlineForm({ deadline, onCancel, onSave }) {
  const [form, setForm] = useState(deadlineToForm(deadline));
  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    onSave(form, deadline?.id);
  };

  return (
    <form onSubmit={submit} className="glass-card grid gap-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{deadline ? "Edit Deadline" : "Add Deadline"}</h2>
        <button type="button" onClick={onCancel} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-5">
        <Input name="title" value={form.title} onChange={change} placeholder="Title" required />
        <Input name="date" type="date" value={form.date} onChange={change} required />
        <Input name="category" value={form.category} onChange={change} placeholder="Category" required />
        <Select name="type" value={form.type} onChange={change} options={["goal", "exam", "deadline"]} />
        <Select name="priority" value={form.priority} onChange={change} options={["low", "medium", "high"]} />
      </div>
      <button className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600">
        Save Deadline
      </button>
    </form>
  );
}

function deadlineToForm(deadline) {
  if (!deadline) return EMPTY_FORM;
  return {
    title: deadline.title || "",
    date: deadline.date || "",
    category: deadline.category || "",
    type: deadline.type || "goal",
    priority: deadline.priority || "medium",
  };
}

function Input(props) {
  return <input {...props} className={FIELD_CLASS} />;
}

function Select({ options, ...props }) {
  return (
    <select {...props} className={FIELD_CLASS}>
      {options.map((option) => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  );
}
