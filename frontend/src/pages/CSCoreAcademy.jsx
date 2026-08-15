import { useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, Check, Pencil, Plus, Target, Trash2, X } from "lucide-react";

import AnimatedProgressBar from "../components/AnimatedProgressBar";
import PageState from "../components/PageState";
import { MutationStatus, ProgressSlider, StatusSegmentedControl } from "../components/ProgressStatusControls";
import { useApiView } from "../hooks/useApiView";
import {
  createCSCoreGoal,
  deleteCSCoreGoal,
  fetchCSCoreView,
  updateCSCoreGoal,
  updateCSCoreSubjectProgress,
  updateCSCoreTopicStatus,
} from "../services/dataService";

const CS_CORE_DESCRIPTION =
  "Track your mastery of the core computer science subjects every SDE interview expects.";
const TOPIC_STATUSES = ["Completed", "Learning", "Planned"];
const inputClass =
  "rounded-xl border border-zinc-200 bg-white/70 px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-emerald-500/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";
const primaryButtonClass =
  "rounded-xl bg-emerald-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "rounded-xl border border-zinc-200 px-3 py-2 text-sm font-semibold text-zinc-700 transition hover:border-emerald-500/40 dark:border-white/10 dark:text-zinc-200";
const dangerButtonClass =
  "rounded-xl border border-rose-500/20 px-3 py-2 text-sm font-semibold text-rose-500 transition hover:bg-rose-500/10";

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clampProgress(value) {
  return Math.min(100, Math.max(0, Math.round(toNumber(value))));
}

export default function CSCoreAcademy() {
  const { data, status, error, refetch } = useApiView(fetchCSCoreView);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <CSCoreAcademyContent data={data} refetch={refetch} />}
    </PageState>
  );
}

function CSCoreAcademyContent({ data, refetch }) {
  const overallProgress = Number(data?.overallProgress ?? 0);
  const subjects = Array.isArray(data?.subjects) ? data.subjects : [];
  const goals = Array.isArray(data?.goals) ? data.goals : [];
  const [goalText, setGoalText] = useState("");
  const [editingGoalId, setEditingGoalId] = useState("");
  const [goalDraft, setGoalDraft] = useState("");
  const [subjectDrafts, setSubjectDrafts] = useState({});
  const [mutationError, setMutationError] = useState("");
  const [subjectSaveStatus, setSubjectSaveStatus] = useState({});
  const [topicSaveStatus, setTopicSaveStatus] = useState({});

  const runMutation = async (action) => {
    setMutationError("");
    try {
      await action();
      await refetch();
    } catch (err) {
      setMutationError(err.message || "Update failed.");
    }
  };

  const addGoal = (event) => {
    event.preventDefault();
    runMutation(async () => {
      await createCSCoreGoal({ text: goalText });
      setGoalText("");
    });
  };

  const updateSubjectDraft = (subject, progressCurrent) => {
    const progress = subject.progress ?? { current: 0, target: 100 };
    const draft = subjectDrafts[subject.id] ?? {
      progressCurrent: progress.current,
    };
    const nextDraft = { ...draft, progressCurrent: clampProgress(progressCurrent) };
    setSubjectDrafts((all) => ({ ...all, [subject.id]: nextDraft }));
    return nextDraft;
  };

  const commitSubjectProgress = async (subject, progressCurrent) => {
    const nextProgress = clampProgress(progressCurrent);
    updateSubjectDraft(subject, nextProgress);
    setMutationError("");
    setSubjectSaveStatus((all) => ({ ...all, [subject.id]: "saving" }));
    try {
      await updateCSCoreSubjectProgress(subject.id, { progressCurrent: nextProgress });
      setSubjectSaveStatus((all) => ({ ...all, [subject.id]: "saved" }));
      await refetch();
    } catch (err) {
      setMutationError(err.message || "Update failed.");
      setSubjectSaveStatus((all) => ({ ...all, [subject.id]: "error" }));
    }
  };

  const commitTopicStatus = async (topic, status) => {
    setMutationError("");
    setTopicSaveStatus((all) => ({ ...all, [topic.id]: "saving" }));
    try {
      await updateCSCoreTopicStatus(topic.id, status);
      setTopicSaveStatus((all) => ({ ...all, [topic.id]: "saved" }));
      await refetch();
    } catch (err) {
      setMutationError(err.message || "Update failed.");
      setTopicSaveStatus((all) => ({ ...all, [topic.id]: "error" }));
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <section className="glass-card gradient-border p-6">
        <div className="flex items-center gap-3">
          <BookOpen className="h-8 w-8 text-emerald-500" />
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">CS Core Academy</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">{CS_CORE_DESCRIPTION}</p>
          </div>
        </div>
        <div className="mt-6">
          <div className="mb-2 flex justify-between text-sm">
            <span>Overall Mastery</span>
            <span className="text-emerald-500">{overallProgress}%</span>
          </div>
          <AnimatedProgressBar progress={overallProgress} color="emerald" height="h-3" />
        </div>
      </section>

      {mutationError && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{mutationError}</p>}

      <section>
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-zinc-900 dark:text-white">
          <Target className="h-5 w-5 text-amber-500" />
          Core Subjects
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          {subjects.length === 0 && (
            <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">
              No CS Core subjects are available yet. Fresh bootstrap subjects will appear here at 0% mastery.
            </p>
          )}
          {subjects.map((subject) => {
            const topics = Array.isArray(subject.topics) ? subject.topics : [];
            const progress = subject.progress ?? { current: 0, target: 100 };
            const draft = subjectDrafts[subject.id] ?? {
              progressCurrent: progress.current,
            };
            const displayProgress = clampProgress(draft.progressCurrent);
            return (
              <div key={subject.id} className="glass-card p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{subject.icon}</span>
                    <h3 className="font-bold text-zinc-900 dark:text-white">{subject.name}</h3>
                  </div>
                  <span className="font-semibold text-emerald-500">{displayProgress}%</span>
                </div>
                <AnimatedProgressBar progress={displayProgress} color="emerald" />
                <div className="mt-5 space-y-3">
                  <ProgressSlider
                    id={`cs-core-progress-${subject.id}`}
                    value={draft.progressCurrent}
                    disabled={subjectSaveStatus[subject.id] === "saving"}
                    ariaLabel={`${subject.name} progress`}
                    onChange={(value) => updateSubjectDraft(subject, value)}
                    onCommit={(value) => commitSubjectProgress(subject, value)}
                  />
                  <MutationStatus status={subjectSaveStatus[subject.id]} />
                </div>
                <div className="mt-5 space-y-3">
                  {topics.length === 0 && <p className="text-sm text-zinc-500">No topics in this subject yet.</p>}
                  {topics.map((topic) => (
                    <div key={topic.id} className="grid gap-3 rounded-xl border border-zinc-200 p-3 text-sm dark:border-white/10">
                      <span className="text-zinc-600 dark:text-zinc-300">{topic.name}</span>
                      <StatusSegmentedControl
                        value={topic.status}
                        options={TOPIC_STATUSES}
                        disabled={topicSaveStatus[topic.id] === "saving"}
                        label={`${topic.name} status`}
                        onChange={(status) => commitTopicStatus(topic, status)}
                      />
                      <MutationStatus status={topicSaveStatus[topic.id]} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="glass-card p-5">
        <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">Upcoming Goals</h2>
        <form onSubmit={addGoal} className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input className={`${inputClass} flex-1`} placeholder="Add a CS Core goal" value={goalText} onChange={(e) => setGoalText(e.target.value)} required />
          <button type="submit" className={`${primaryButtonClass} inline-flex items-center justify-center gap-2`}>
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>
        <div className="space-y-3">
          {goals.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No CS Core goals yet. Add the next topic or revision target above.</p>}
          {goals.map((goal) => (
            <div key={goal.id} className="flex items-center gap-2 rounded-xl border border-zinc-200 p-3 text-sm text-zinc-600 dark:border-white/10 dark:text-zinc-300">
              {editingGoalId === goal.id ? (
                <>
                  <input className={`${inputClass} flex-1`} value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} />
                  <button type="button" className={primaryButtonClass} onClick={() => runMutation(async () => { await updateCSCoreGoal(goal.id, { text: goalDraft }); setEditingGoalId(""); })}><Check className="h-4 w-4" /></button>
                  <button type="button" className={secondaryButtonClass} onClick={() => setEditingGoalId("")}><X className="h-4 w-4" /></button>
                </>
              ) : (
                <>
                  <span className="flex-1">- {goal.text}</span>
                  <button type="button" className={secondaryButtonClass} onClick={() => { setEditingGoalId(goal.id); setGoalDraft(goal.text); }}><Pencil className="h-4 w-4" /></button>
                  <button type="button" className={dangerButtonClass} onClick={() => runMutation(() => deleteCSCoreGoal(goal.id))}><Trash2 className="h-4 w-4" /></button>
                </>
              )}
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
