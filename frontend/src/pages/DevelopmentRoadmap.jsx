import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Code2, Pencil, Plus, Rocket, Server, Target, Trash2, Wrench, X } from "lucide-react";

import AnimatedProgressBar from "../components/AnimatedProgressBar";
import PageState from "../components/PageState";
import { MutationStatus, ProgressSlider, StatusSegmentedControl } from "../components/ProgressStatusControls";
import SelectField from "../components/SelectField";
import { useApiView } from "../hooks/useApiView";
import {
  createDevelopmentRoadmapGoal,
  createDevelopmentRoadmapProject,
  deleteDevelopmentRoadmapGoal,
  deleteDevelopmentRoadmapProject,
  fetchDevelopmentRoadmapView,
  updateDevelopmentRoadmapGoal,
  updateDevelopmentRoadmapItem,
  updateDevelopmentRoadmapProject,
} from "../services/dataService";

const ITEM_STATUSES = ["Completed", "Learning", "Planned"];
const PROJECT_STATUSES = ["Planned", "Building", "In Progress", "Completed"];
const inputClass =
  "rounded-xl border border-zinc-200 bg-white/70 px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-emerald-500/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";
const primaryButtonClass =
  "rounded-xl bg-emerald-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "rounded-xl border border-zinc-200 px-3 py-2 text-sm font-semibold text-zinc-700 transition hover:border-emerald-500/40 dark:border-white/10 dark:text-zinc-200";
const dangerButtonClass =
  "rounded-xl border border-rose-500/20 px-3 py-2 text-sm font-semibold text-rose-500 transition hover:bg-rose-500/10";
const emptyProject = { name: "", stack: "", status: "Planned" };

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clampProgress(value) {
  return Math.min(100, Math.max(0, Math.round(toNumber(value))));
}

function statusForProgress(progress) {
  if (progress <= 0) return "Planned";
  if (progress >= 100) return "Completed";
  return "Learning";
}

function progressForStatus(status, currentProgress) {
  if (status === "Planned") return 0;
  if (status === "Completed") return 100;
  if (status === "Learning") {
    const current = clampProgress(currentProgress);
    return current > 0 && current < 100 ? current : 50;
  }
  return clampProgress(currentProgress);
}

export default function DevelopmentRoadmap() {
  const { data, status, error, refetch } = useApiView(fetchDevelopmentRoadmapView);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <DevelopmentRoadmapContent data={data} refetch={refetch} />}
    </PageState>
  );
}

function DevelopmentRoadmapContent({ data, refetch }) {
  const overview = data?.overview ?? { description: "", overallCompletion: 0 };
  const frontendDevelopment = Array.isArray(data?.frontendDevelopment) ? data.frontendDevelopment : [];
  const backendDevelopment = Array.isArray(data?.backendDevelopment) ? data.backendDevelopment : [];
  const engineeringTools = Array.isArray(data?.engineeringTools) ? data.engineeringTools : [];
  const projectsBuilt = Array.isArray(data?.projectsBuilt) ? data.projectsBuilt : [];
  const upcomingGoals = Array.isArray(data?.upcomingGoals) ? data.upcomingGoals : [];
  const [itemDrafts, setItemDrafts] = useState({});
  const [projectForm, setProjectForm] = useState(emptyProject);
  const [editingProjectId, setEditingProjectId] = useState("");
  const [projectDraft, setProjectDraft] = useState(emptyProject);
  const [goalText, setGoalText] = useState("");
  const [editingGoalId, setEditingGoalId] = useState("");
  const [goalDraft, setGoalDraft] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [itemSaveStatus, setItemSaveStatus] = useState({});

  const runMutation = async (action) => {
    setMutationError("");
    try {
      await action();
      await refetch();
    } catch (err) {
      setMutationError(err.message || "Update failed.");
    }
  };

  const saveRoadmapItemControls = async (item, payload) => {
    setMutationError("");
    setItemSaveStatus((all) => ({ ...all, [item.id]: "saving" }));
    try {
      await updateDevelopmentRoadmapItem(item.id, payload);
      setItemSaveStatus((all) => ({ ...all, [item.id]: "saved" }));
      await refetch();
    } catch (err) {
      setMutationError(err.message || "Update failed.");
      setItemSaveStatus((all) => ({ ...all, [item.id]: "error" }));
    }
  };

  const updateItemDraft = (item, updates) => {
    const currentProgress = item.progress ?? { current: 0, target: 100 };
    const currentDraft = itemDrafts[item.id] ?? {
      progressCurrent: currentProgress.current,
      status: item.status ?? null,
    };
    const nextDraft = { ...currentDraft, ...updates };
    setItemDrafts((all) => ({ ...all, [item.id]: nextDraft }));
    return nextDraft;
  };

  const handleItemProgressChange = (item, progressCurrent) => {
    const nextProgress = clampProgress(progressCurrent);
    updateItemDraft(item, {
      progressCurrent: nextProgress,
      status: statusForProgress(nextProgress),
    });
  };

  const commitItemProgress = (item, progressCurrent) => {
    const nextProgress = clampProgress(progressCurrent);
    const nextStatus = statusForProgress(nextProgress);
    updateItemDraft(item, {
      progressCurrent: nextProgress,
      status: nextStatus,
    });
    return saveRoadmapItemControls(item, {
      progressCurrent: nextProgress,
      status: nextStatus,
    });
  };

  const commitItemStatus = (item, status) => {
    const progress = item.progress ?? { current: 0, target: 100 };
    const draft = itemDrafts[item.id] ?? {
      progressCurrent: progress.current,
      status: item.status ?? null,
    };
    const nextProgress = progressForStatus(status, draft.progressCurrent);
    updateItemDraft(item, {
      progressCurrent: nextProgress,
      status,
    });
    return saveRoadmapItemControls(item, {
      progressCurrent: nextProgress,
      status,
    });
  };

  const addProject = (event) => {
    event.preventDefault();
    runMutation(async () => {
      await createDevelopmentRoadmapProject({ ...projectForm, stack: projectForm.stack || null });
      setProjectForm(emptyProject);
    });
  };

  const saveProject = (id) =>
    runMutation(async () => {
      await updateDevelopmentRoadmapProject(id, { ...projectDraft, stack: projectDraft.stack || null });
      setEditingProjectId("");
    });

  const addGoal = (event) => {
    event.preventDefault();
    runMutation(async () => {
      await createDevelopmentRoadmapGoal({ text: goalText });
      setGoalText("");
    });
  };

  const renderRoadmapItems = (items) => (
    <div className="grid gap-4 md:grid-cols-2">
      {items.length === 0 && (
        <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">
          No roadmap items in this section yet.
        </p>
      )}
      {items.map((item) => {
        const progress = item.progress ?? { current: 0, target: 100 };
        const draft = itemDrafts[item.id] ?? {
          progressCurrent: progress.current,
          status: item.status ?? null,
        };
        const displayProgress = clampProgress(draft.progressCurrent);
        return (
          <div key={item.id} className="glass-card p-5">
            <div className="mb-3 flex justify-between gap-3">
              <h3 className="font-semibold text-zinc-900 dark:text-white">{item.name}</h3>
              <span className="text-sm font-semibold text-emerald-500">{displayProgress}%</span>
            </div>
            <AnimatedProgressBar progress={displayProgress} color="emerald" />
            <div className="mt-5 space-y-5">
              <ProgressSlider
                id={`roadmap-progress-${item.id}`}
                value={draft.progressCurrent}
                disabled={itemSaveStatus[item.id] === "saving"}
                ariaLabel={`${item.name} progress`}
                onChange={(value) => handleItemProgressChange(item, value)}
                onCommit={(value) => commitItemProgress(item, value)}
              />
              <StatusSegmentedControl
                value={draft.status}
                options={ITEM_STATUSES}
                disabled={itemSaveStatus[item.id] === "saving"}
                label={`${item.name} status`}
                onChange={(status) => commitItemStatus(item, status)}
              />
              <MutationStatus status={itemSaveStatus[item.id]} />
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <section className="glass-card gradient-border p-6">
        <div className="flex items-center gap-3">
          <Code2 className="h-8 w-8 text-emerald-500" />
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Development Roadmap</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">{overview.description}</p>
          </div>
        </div>
        <div className="mt-5">
          <div className="mb-2 flex justify-between text-sm">
            <span>Overall Progress</span>
            <span className="text-emerald-500">{overview.overallCompletion}%</span>
          </div>
          <AnimatedProgressBar progress={overview.overallCompletion} color="emerald" height="h-3" />
        </div>
      </section>

      {mutationError && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{mutationError}</p>}

      <section>
        <div className="mb-4 flex items-center gap-2">
          <Code2 className="text-cyan-500" />
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Frontend Development</h2>
        </div>
        {renderRoadmapItems(frontendDevelopment)}
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <Server className="text-violet-500" />
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Backend Development</h2>
        </div>
        {renderRoadmapItems(backendDevelopment)}
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <Wrench className="text-amber-500" />
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Engineering Tools</h2>
        </div>
        {renderRoadmapItems(engineeringTools)}
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <Rocket className="text-rose-500" />
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Projects Built</h2>
        </div>
        <form onSubmit={addProject} className="mb-4 grid gap-3 lg:grid-cols-[1fr_1fr_180px_auto]">
          <input className={inputClass} placeholder="Project name" value={projectForm.name} onChange={(e) => setProjectForm((form) => ({ ...form, name: e.target.value }))} required />
          <input className={inputClass} placeholder="Stack" value={projectForm.stack} onChange={(e) => setProjectForm((form) => ({ ...form, stack: e.target.value }))} />
          <SelectField className={inputClass} name="status" value={projectForm.status} options={PROJECT_STATUSES} ariaLabel="Project status" onValueChange={(value) => setProjectForm((form) => ({ ...form, status: value }))} />
          <button type="submit" className={`${primaryButtonClass} inline-flex items-center justify-center gap-2`}><Plus className="h-4 w-4" /> Add</button>
        </form>
        <div className="grid gap-4 md:grid-cols-2">
          {projectsBuilt.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No roadmap projects yet. Add your first build above.</p>}
          {projectsBuilt.map((project) => (
            <div key={project.id} className="glass-card p-5">
              {editingProjectId === project.id ? (
                <div className="grid gap-3">
                  <input className={inputClass} value={projectDraft.name} onChange={(e) => setProjectDraft((draft) => ({ ...draft, name: e.target.value }))} />
                  <input className={inputClass} value={projectDraft.stack} onChange={(e) => setProjectDraft((draft) => ({ ...draft, stack: e.target.value }))} />
                  <SelectField className={inputClass} name="status" value={projectDraft.status} options={PROJECT_STATUSES} ariaLabel="Project status" onValueChange={(value) => setProjectDraft((draft) => ({ ...draft, status: value }))} />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => saveProject(project.id)} className={primaryButtonClass}><Check className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setEditingProjectId("")} className={secondaryButtonClass}><X className="h-4 w-4" /></button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-zinc-900 dark:text-white">{project.name}</h3>
                    <p className="mt-2 text-sm text-zinc-500">{project.stack || "No stack set"}</p>
                    <span className="badge mt-3 bg-emerald-500/10 text-emerald-500">{project.status}</span>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className={secondaryButtonClass} onClick={() => { setEditingProjectId(project.id); setProjectDraft({ name: project.name, stack: project.stack ?? "", status: project.status }); }}><Pencil className="h-4 w-4" /></button>
                    <button type="button" className={dangerButtonClass} onClick={() => runMutation(() => deleteDevelopmentRoadmapProject(project.id))}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Target className="text-emerald-500" />
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Upcoming Goals</h2>
        </div>
        <form onSubmit={addGoal} className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input className={`${inputClass} flex-1`} placeholder="Add a roadmap goal" value={goalText} onChange={(e) => setGoalText(e.target.value)} required />
          <button type="submit" className={`${primaryButtonClass} inline-flex items-center justify-center gap-2`}><Plus className="h-4 w-4" /> Add</button>
        </form>
        <div className="space-y-3">
          {upcomingGoals.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No upcoming roadmap goals yet. Add the next milestone above.</p>}
          {upcomingGoals.map((goal) => (
            <div key={goal.id} className="flex items-center gap-2 rounded-xl border border-zinc-200 p-3 text-sm text-zinc-600 dark:border-white/10 dark:text-zinc-300">
              {editingGoalId === goal.id ? (
                <>
                  <input className={`${inputClass} flex-1`} value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} />
                  <button type="button" className={primaryButtonClass} onClick={() => runMutation(async () => { await updateDevelopmentRoadmapGoal(goal.id, { text: goalDraft }); setEditingGoalId(""); })}><Check className="h-4 w-4" /></button>
                  <button type="button" className={secondaryButtonClass} onClick={() => setEditingGoalId("")}><X className="h-4 w-4" /></button>
                </>
              ) : (
                <>
                  <span className="flex-1">- {goal.text}</span>
                  <button type="button" className={secondaryButtonClass} onClick={() => { setEditingGoalId(goal.id); setGoalDraft(goal.text); }}><Pencil className="h-4 w-4" /></button>
                  <button type="button" className={dangerButtonClass} onClick={() => runMutation(() => deleteDevelopmentRoadmapGoal(goal.id))}><Trash2 className="h-4 w-4" /></button>
                </>
              )}
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
