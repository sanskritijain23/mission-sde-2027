import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Code2, Pencil, Plus, Save, Target, Trash2, Trophy, X } from "lucide-react";
import DifficultyStats from "../components/DifficultyStats";
import LeetCodeProgress from "../components/LeetCodeProgress";
import PageState from "../components/PageState";
import SelectField from "../components/SelectField";
import { useApiView } from "../hooks/useApiView";
import {
  createDSAProblem,
  createDSATarget,
  deleteDSAProblem,
  deleteDSATarget,
  fetchDSAJourneyView,
  updateDSAOverview,
  updateDSAProblem,
  updateDSATarget,
  updateDSATopic,
} from "../services/dataService";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const PROBLEM_STATUSES = ["Solved", "Revision"];
const TARGET_PRIORITIES = ["low", "medium", "high"];
const inputClass =
  "rounded-xl border border-zinc-200 bg-white/70 px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-emerald-500/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";
const primaryButtonClass =
  "rounded-xl bg-emerald-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "rounded-xl border border-zinc-200 px-3 py-2 text-sm font-semibold text-zinc-700 transition hover:border-emerald-500/40 dark:border-white/10 dark:text-zinc-200";
const dangerButtonClass =
  "rounded-xl border border-rose-500/20 px-3 py-2 text-sm font-semibold text-rose-500 transition hover:bg-rose-500/10";

const emptyProblem = { title: "", difficulty: "Easy", topicId: "", status: "Solved" };
const emptyTarget = { title: "", progressCurrent: 0, progressTarget: 100, priority: "medium" };

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default function DSAJourney() {
  const { data, status, error, refetch } = useApiView(fetchDSAJourneyView);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <DSAJourneyContent data={data} refetch={refetch} />}
    </PageState>
  );
}

function DSAJourneyContent({ data, refetch }) {
  const totalProblemsSolved = Number(data?.totalProblemsSolved ?? 0);
  const currentGoal = data?.currentGoal ?? { current: totalProblemsSolved, target: 0 };
  const ultimateGoal = data?.ultimateGoal ?? { current: totalProblemsSolved, target: 0 };
  const difficultyBreakdown = data?.difficultyBreakdown ?? { easy: 0, medium: 0, hard: 0 };
  const topics = Array.isArray(data?.topics) ? data.topics : [];
  const recentProblems = Array.isArray(data?.recentProblems) ? data.recentProblems : [];
  const nextTargets = Array.isArray(data?.nextTargets) ? data.nextTargets : [];
  const streak = data?.streak ?? { current: 0 };
  const [problemForm, setProblemForm] = useState(emptyProblem);
  const [editingProblemId, setEditingProblemId] = useState("");
  const [problemDraft, setProblemDraft] = useState(emptyProblem);
  const [targetForm, setTargetForm] = useState(emptyTarget);
  const [editingTargetId, setEditingTargetId] = useState("");
  const [targetDraft, setTargetDraft] = useState(emptyTarget);
  const [topicDrafts, setTopicDrafts] = useState({});
  const [goalDraft, setGoalDraft] = useState({
    currentGoalTarget: currentGoal.target ?? 0,
    problemsSolvedTarget: ultimateGoal.target ?? 0,
  });
  const [mutationError, setMutationError] = useState("");

  const topicOptions = useMemo(() => topics.map((topic) => ({ id: topic.id, name: topic.name })), [topics]);

  const runMutation = async (action) => {
    setMutationError("");
    try {
      await action();
      await refetch();
    } catch (err) {
      setMutationError(err.message || "Update failed.");
    }
  };

  const submitProblem = (event) => {
    event.preventDefault();
    runMutation(async () => {
      await createDSAProblem({
        ...problemForm,
        topicId: problemForm.topicId || topicOptions[0]?.id,
      });
      setProblemForm(emptyProblem);
    });
  };

  const saveProblem = (id) =>
    runMutation(async () => {
      await updateDSAProblem(id, { ...problemDraft, topicId: problemDraft.topicId || topicOptions[0]?.id });
      setEditingProblemId("");
    });

  const submitTarget = (event) => {
    event.preventDefault();
    runMutation(async () => {
      await createDSATarget({
        ...targetForm,
        progressCurrent: toNumber(targetForm.progressCurrent),
        progressTarget: toNumber(targetForm.progressTarget, 100),
      });
      setTargetForm(emptyTarget);
    });
  };

  const saveTarget = (id) =>
    runMutation(async () => {
      await updateDSATarget(id, {
        ...targetDraft,
        progressCurrent: toNumber(targetDraft.progressCurrent),
        progressTarget: toNumber(targetDraft.progressTarget, 100),
      });
      setEditingTargetId("");
    });

  const saveTopic = (topic) =>
    runMutation(async () => {
      const draft = topicDrafts[topic.id] ?? {
        progressCurrent: topic.progress?.current ?? 0,
        progressTarget: topic.progress?.target ?? 100,
        levelLabel: topic.levelLabel ?? "",
        focus: topic.focus ?? "",
      };
      await updateDSATopic(topic.id, {
        progressCurrent: toNumber(draft.progressCurrent),
        progressTarget: toNumber(draft.progressTarget, 100),
        levelLabel: draft.levelLabel || null,
        focus: draft.focus || null,
      });
    });

  const saveOverview = () =>
    runMutation(() =>
      updateDSAOverview({
        currentGoalTarget: toNumber(goalDraft.currentGoalTarget),
        problemsSolvedTarget: toNumber(goalDraft.problemsSolvedTarget),
      })
    );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <section className="glass-card gradient-border p-6">
        <div className="flex items-center gap-3">
          <Code2 className="h-8 w-8 text-emerald-500" />
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">DSA Journey</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Tracking my problem solving growth for SDE preparation
            </p>
          </div>
        </div>
      </section>

      {mutationError && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{mutationError}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-card p-5">
          <Trophy className="mb-3 h-5 w-5 text-amber-500" />
          <p className="text-sm text-zinc-500">Problems Solved</p>
          <h2 className="text-3xl font-bold">{totalProblemsSolved}</h2>
        </div>
        <div className="glass-card p-5">
          <Target className="mb-3 h-5 w-5 text-emerald-500" />
          <p className="text-sm text-zinc-500">Next Goal</p>
          <h2 className="text-3xl font-bold">{currentGoal.target}</h2>
        </div>
        <div className="glass-card p-5">
          <Code2 className="mb-3 h-5 w-5 text-cyan-500" />
          <p className="text-sm text-zinc-500">Topics Covered</p>
          <h2 className="text-3xl font-bold">{topics.length}</h2>
        </div>
      </div>

      <section className="glass-card p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Goal Targets</h2>
          <button type="button" onClick={saveOverview} className={`${primaryButtonClass} inline-flex items-center gap-2`}>
            <Save className="h-4 w-4" /> Save
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-zinc-500">
            Next goal target
            <input className={`${inputClass} mt-1 w-full`} type="number" min="0" value={goalDraft.currentGoalTarget} onChange={(e) => setGoalDraft((draft) => ({ ...draft, currentGoalTarget: e.target.value }))} />
          </label>
          <label className="text-sm text-zinc-500">
            Ultimate goal target
            <input className={`${inputClass} mt-1 w-full`} type="number" min="0" value={goalDraft.problemsSolvedTarget} onChange={(e) => setGoalDraft((draft) => ({ ...draft, problemsSolvedTarget: e.target.value }))} />
          </label>
        </div>
      </section>

      <LeetCodeProgress totalProblemsSolved={totalProblemsSolved} ultimateGoal={ultimateGoal} streak={streak.current} difficultyBreakdown={difficultyBreakdown} />

      <section>
        <h2 className="mb-4 text-xl font-bold">Problem Difficulty</h2>
        <DifficultyStats difficultyBreakdown={difficultyBreakdown} />
      </section>

      <section className="glass-card p-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-bold text-zinc-900 dark:text-white">Recent Coding Activity</h2>
        </div>
        <form onSubmit={submitProblem} className="mb-5 grid gap-3 lg:grid-cols-[1fr_160px_180px_150px_auto]">
          <input className={inputClass} placeholder="Problem title" value={problemForm.title} onChange={(e) => setProblemForm((form) => ({ ...form, title: e.target.value }))} required />
          <SelectField className={inputClass} name="difficulty" value={problemForm.difficulty} options={DIFFICULTIES} ariaLabel="Problem difficulty" onValueChange={(value) => setProblemForm((form) => ({ ...form, difficulty: value }))} />
          <SelectField className={inputClass} name="topicId" value={problemForm.topicId || topicOptions[0]?.id || ""} options={topicOptions.map((topic) => ({ value: topic.id, label: topic.name }))} ariaLabel="Problem topic" onValueChange={(value) => setProblemForm((form) => ({ ...form, topicId: value }))} disabled={topicOptions.length === 0} />
          <SelectField className={inputClass} name="status" value={problemForm.status} options={PROBLEM_STATUSES} ariaLabel="Problem status" onValueChange={(value) => setProblemForm((form) => ({ ...form, status: value }))} />
          <button type="submit" disabled={topicOptions.length === 0} className={`${primaryButtonClass} inline-flex items-center justify-center gap-2`}><Plus className="h-4 w-4" /> Log</button>
        </form>
        {topicOptions.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No DSA topics exist yet. Once bootstrap topics are available, logged problems can be attached here.</p>}
        <div className="space-y-4">
          {recentProblems.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No problems logged yet. Add your first solved or revision problem above.</p>}
          {recentProblems.map((problem) => {
            const isEditing = editingProblemId === problem.id;
            return (
              <div key={problem.id} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
                {isEditing ? (
                  <div className="grid gap-3 lg:grid-cols-[1fr_150px_180px_150px_auto_auto]">
                    <input className={inputClass} value={problemDraft.title} onChange={(e) => setProblemDraft((draft) => ({ ...draft, title: e.target.value }))} />
                    <SelectField className={inputClass} name="difficulty" value={problemDraft.difficulty} options={DIFFICULTIES} ariaLabel="Problem difficulty" onValueChange={(value) => setProblemDraft((draft) => ({ ...draft, difficulty: value }))} />
                    <SelectField className={inputClass} name="topicId" value={problemDraft.topicId} options={topicOptions.map((topic) => ({ value: topic.id, label: topic.name }))} ariaLabel="Problem topic" onValueChange={(value) => setProblemDraft((draft) => ({ ...draft, topicId: value }))} />
                    <SelectField className={inputClass} name="status" value={problemDraft.status} options={PROBLEM_STATUSES} ariaLabel="Problem status" onValueChange={(value) => setProblemDraft((draft) => ({ ...draft, status: value }))} />
                    <button type="button" onClick={() => saveProblem(problem.id)} className={primaryButtonClass}><Check className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setEditingProblemId("")} className={secondaryButtonClass}><X className="h-4 w-4" /></button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-zinc-900 dark:text-white">{problem.title}</h3>
                      <p className="mt-1 text-xs text-zinc-500">{problem.topic} / {problem.difficulty} / {problem.status} / {problem.solvedDate}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className={secondaryButtonClass} onClick={() => { setEditingProblemId(problem.id); setProblemDraft({ title: problem.title, difficulty: problem.difficulty, topicId: topicOptions.find((topic) => topic.name === problem.topic)?.id || topicOptions[0]?.id || "", status: problem.status }); }}><Pencil className="h-4 w-4" /></button>
                      <button type="button" className={dangerButtonClass} onClick={() => runMutation(() => deleteDSAProblem(problem.id))}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="glass-card p-5">
        <h2 className="mb-4 font-bold text-zinc-900 dark:text-white">Next Targets</h2>
        <form onSubmit={submitTarget} className="mb-5 grid gap-3 lg:grid-cols-[1fr_120px_120px_150px_auto]">
          <input className={inputClass} placeholder="Target title" value={targetForm.title} onChange={(e) => setTargetForm((form) => ({ ...form, title: e.target.value }))} required />
          <input className={inputClass} type="number" min="0" max="100" value={targetForm.progressCurrent} onChange={(e) => setTargetForm((form) => ({ ...form, progressCurrent: e.target.value }))} />
          <input className={inputClass} type="number" min="0" max="100" value={targetForm.progressTarget} onChange={(e) => setTargetForm((form) => ({ ...form, progressTarget: e.target.value }))} />
          <SelectField className={inputClass} name="priority" value={targetForm.priority} options={TARGET_PRIORITIES} ariaLabel="Target priority" onValueChange={(value) => setTargetForm((form) => ({ ...form, priority: value }))} />
          <button type="submit" className={`${primaryButtonClass} inline-flex items-center justify-center gap-2`}><Plus className="h-4 w-4" /> Add</button>
        </form>
        <div className="space-y-3">
          {nextTargets.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No next targets yet. Add a short-term goal above.</p>}
          {nextTargets.map((target) => (
            <div key={target.id} className="rounded-xl border border-zinc-200 p-4 dark:border-white/10">
              {editingTargetId === target.id ? (
                <div className="grid gap-3 lg:grid-cols-[1fr_120px_120px_150px_auto_auto]">
                  <input className={inputClass} value={targetDraft.title} onChange={(e) => setTargetDraft((draft) => ({ ...draft, title: e.target.value }))} />
                  <input className={inputClass} type="number" min="0" max="100" value={targetDraft.progressCurrent} onChange={(e) => setTargetDraft((draft) => ({ ...draft, progressCurrent: e.target.value }))} />
                  <input className={inputClass} type="number" min="0" max="100" value={targetDraft.progressTarget} onChange={(e) => setTargetDraft((draft) => ({ ...draft, progressTarget: e.target.value }))} />
                  <SelectField className={inputClass} name="priority" value={targetDraft.priority} options={TARGET_PRIORITIES} ariaLabel="Target priority" onValueChange={(value) => setTargetDraft((draft) => ({ ...draft, priority: value }))} />
                  <button type="button" onClick={() => saveTarget(target.id)} className={primaryButtonClass}><Check className="h-4 w-4" /></button>
                  <button type="button" onClick={() => setEditingTargetId("")} className={secondaryButtonClass}><X className="h-4 w-4" /></button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-zinc-800 dark:text-white">{target.title}</h3>
                    <p className="text-xs text-zinc-500">{target.progress?.current ?? 0}/{target.progress?.target ?? 100} / {target.priority}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className={secondaryButtonClass} onClick={() => { setEditingTargetId(target.id); setTargetDraft({ title: target.title, progressCurrent: target.progress?.current ?? 0, progressTarget: target.progress?.target ?? 100, priority: target.priority }); }}><Pencil className="h-4 w-4" /></button>
                    <button type="button" className={dangerButtonClass} onClick={() => runMutation(() => deleteDSATarget(target.id))}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Topic Mastery</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {topics.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No DSA topics available yet.</p>}
          {topics.map((topic) => {
            const draft = topicDrafts[topic.id] ?? {
              progressCurrent: topic.progress?.current ?? 0,
              progressTarget: topic.progress?.target ?? 100,
              levelLabel: topic.levelLabel ?? "",
              focus: topic.focus ?? "",
            };
            return (
              <div key={topic.id} className="glass-card p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-zinc-900 dark:text-white">{topic.name}</h3>
                  <button type="button" onClick={() => saveTopic(topic)} className={`${secondaryButtonClass} inline-flex items-center gap-2`}><Save className="h-4 w-4" /> Save</button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input className={inputClass} type="number" min="0" max="100" value={draft.progressCurrent} onChange={(e) => setTopicDrafts((all) => ({ ...all, [topic.id]: { ...draft, progressCurrent: e.target.value } }))} />
                  <input className={inputClass} type="number" min="0" max="100" value={draft.progressTarget} onChange={(e) => setTopicDrafts((all) => ({ ...all, [topic.id]: { ...draft, progressTarget: e.target.value } }))} />
                  <input className={inputClass} placeholder="Mastery label" value={draft.levelLabel} onChange={(e) => setTopicDrafts((all) => ({ ...all, [topic.id]: { ...draft, levelLabel: e.target.value } }))} />
                  <input className={inputClass} placeholder="Focus" value={draft.focus} onChange={(e) => setTopicDrafts((all) => ({ ...all, [topic.id]: { ...draft, focus: e.target.value } }))} />
                </div>
                <p className="mt-3 text-xs text-zinc-500">{topic.solvedCount ?? 0} solved</p>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
