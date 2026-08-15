import { useState } from "react";
import { motion } from "framer-motion";
import { Building2, Check, CheckCircle2, Pencil, Plus, Save, Swords, Target, Trash2, X } from "lucide-react";

import AnimatedProgressBar from "../components/AnimatedProgressBar";
import PageState from "../components/PageState";
import { useApiView } from "../hooks/useApiView";
import {
  createInterviewCompany,
  deleteInterviewCompany,
  fetchInterviewArenaView,
  updateInterviewChecklistItem,
  updateInterviewCompany,
  updateInterviewPrepArea,
  updateInterviewPrepTopicStatus,
} from "../services/dataService";

const TOPIC_STATUSES = ["Completed", "Learning", "Planned"];
const COMPANY_STATUSES = ["Target", "Applied", "Interviewing", "Offer", "Rejected"];
const inputClass =
  "rounded-xl border border-zinc-200 bg-white/70 px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-emerald-500/60 dark:border-white/10 dark:bg-white/[0.04] dark:text-white";
const primaryButtonClass =
  "rounded-xl bg-emerald-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "rounded-xl border border-zinc-200 px-3 py-2 text-sm font-semibold text-zinc-700 transition hover:border-emerald-500/40 dark:border-white/10 dark:text-zinc-200";
const dangerButtonClass =
  "rounded-xl border border-rose-500/20 px-3 py-2 text-sm font-semibold text-rose-500 transition hover:bg-rose-500/10";
const emptyCompany = { name: "", status: "Target" };

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default function InterviewArena() {
  const { data, status, error, refetch } = useApiView(fetchInterviewArenaView);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <InterviewArenaContent data={data} refetch={refetch} />}
    </PageState>
  );
}

function InterviewArenaContent({ data, refetch }) {
  const overview = data?.overview ?? {
    mockInterviews: { current: 0, target: 0 },
    questionsPracticed: 0,
    companiesTargeted: 0,
    readiness: 0,
  };
  const preparationAreas = Array.isArray(data?.preparationAreas) ? data.preparationAreas : [];
  const targetCompanies = Array.isArray(data?.targetCompanies) ? data.targetCompanies : [];
  const checklist = Array.isArray(data?.checklist) ? data.checklist : [];
  const [areaDrafts, setAreaDrafts] = useState({});
  const [companyForm, setCompanyForm] = useState(emptyCompany);
  const [editingCompanyId, setEditingCompanyId] = useState("");
  const [companyDraft, setCompanyDraft] = useState(emptyCompany);
  const [mutationError, setMutationError] = useState("");

  const runMutation = async (action) => {
    setMutationError("");
    try {
      await action();
      await refetch();
    } catch (err) {
      setMutationError(err.message || "Update failed.");
    }
  };

  const toggleChecklist = (item) => runMutation(() => updateInterviewChecklistItem(item.id, !item.completed));

  const saveArea = (area) =>
    runMutation(() => {
      const draft = areaDrafts[area.id] ?? {
        progressCurrent: area.progress?.current ?? 0,
        progressTarget: area.progress?.target ?? 100,
      };
      return updateInterviewPrepArea(area.id, {
        progressCurrent: toNumber(draft.progressCurrent),
        progressTarget: toNumber(draft.progressTarget, 100),
      });
    });

  const addCompany = (event) => {
    event.preventDefault();
    runMutation(async () => {
      await createInterviewCompany(companyForm);
      setCompanyForm(emptyCompany);
    });
  };

  const saveCompany = (id) =>
    runMutation(async () => {
      await updateInterviewCompany(id, companyDraft);
      setEditingCompanyId("");
    });

  const stats = [
    { title: "Mock Interviews", value: overview.mockInterviews?.current ?? 0, subtitle: `Target: ${overview.mockInterviews?.target ?? 0}` },
    { title: "Questions Practiced", value: overview.questionsPracticed ?? 0, subtitle: "Coding + CS" },
    { title: "Companies Targeted", value: overview.companiesTargeted ?? targetCompanies.length, subtitle: "Preparation List" },
    { title: "Readiness", value: `${overview.readiness ?? 0}%`, subtitle: "Interview Ready" },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <section className="glass-card gradient-border p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
            <Swords className="h-6 w-6 text-emerald-500" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Interview Arena</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Prepare, practice and track your interview readiness.</p>
          </div>
        </div>
      </section>

      {mutationError && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{mutationError}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item, index) => (
          <motion.div key={item.title} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }} whileHover={{ y: -4 }} className="glass-card p-5 hover:border-emerald-500/30">
            <p className="text-sm text-zinc-500">{item.title}</p>
            <h3 className="mt-2 text-3xl font-bold text-zinc-900 dark:text-white">{item.value}</h3>
            <p className="mt-1 text-xs text-zinc-500">{item.subtitle}</p>
          </motion.div>
        ))}
      </div>

      <section>
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
          <Target className="h-5 w-5 text-amber-500" />
          Preparation Areas
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          {preparationAreas.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No preparation areas are available yet. Fresh bootstrap areas will appear here at 0% readiness.</p>}
          {preparationAreas.map((area) => {
            const progress = area.progress ?? { current: 0, target: 100 };
            const percent = progress.target > 0 ? Math.round((progress.current / progress.target) * 100) : 0;
            const topics = Array.isArray(area.topics) ? area.topics : [];
            const draft = areaDrafts[area.id] ?? {
              progressCurrent: progress.current,
              progressTarget: progress.target,
            };
            return (
              <div key={area.id} className="glass-card p-5 transition-all hover:-translate-y-1 hover:border-emerald-500/30">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{area.icon}</span>
                    <h3 className="font-bold text-zinc-900 dark:text-white">{area.name}</h3>
                  </div>
                  <span className="font-semibold text-emerald-500">{percent}%</span>
                </div>
                <AnimatedProgressBar progress={percent} color="emerald" />
                <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <input className={inputClass} type="number" min="0" max="100" value={draft.progressCurrent} onChange={(e) => setAreaDrafts((all) => ({ ...all, [area.id]: { ...draft, progressCurrent: e.target.value } }))} />
                  <input className={inputClass} type="number" min="0" max="100" value={draft.progressTarget} onChange={(e) => setAreaDrafts((all) => ({ ...all, [area.id]: { ...draft, progressTarget: e.target.value } }))} />
                  <button type="button" onClick={() => saveArea(area)} className={`${secondaryButtonClass} inline-flex items-center justify-center gap-2`}><Save className="h-4 w-4" /> Save</button>
                </div>
                <div className="mt-5 space-y-3">
                  {topics.length === 0 && <p className="text-sm text-zinc-500">No prep topics in this area yet.</p>}
                  {topics.map((topic) => (
                    <div key={topic.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-zinc-600 dark:text-zinc-300">{topic.name}</span>
                      <select className={inputClass} value={topic.status} onChange={(e) => runMutation(() => updateInterviewPrepTopicStatus(topic.id, e.target.value))}>
                        {TOPIC_STATUSES.map((status) => <option key={status}>{status}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="glass-card p-5">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
          <Building2 className="h-5 w-5 text-cyan-500" />
          Target Companies
        </h2>
        <form onSubmit={addCompany} className="mb-4 grid gap-3 sm:grid-cols-[1fr_180px_auto]">
          <input className={inputClass} placeholder="Company name" value={companyForm.name} onChange={(e) => setCompanyForm((form) => ({ ...form, name: e.target.value }))} required />
          <select className={inputClass} value={companyForm.status} onChange={(e) => setCompanyForm((form) => ({ ...form, status: e.target.value }))}>{COMPANY_STATUSES.map((status) => <option key={status}>{status}</option>)}</select>
          <button type="submit" className={`${primaryButtonClass} inline-flex items-center justify-center gap-2`}><Plus className="h-4 w-4" /> Add</button>
        </form>
        <div className="space-y-3">
          {targetCompanies.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No target companies yet. Add a company to begin tracking prep status.</p>}
          {targetCompanies.map((company) => (
            <div key={company.id} className="rounded-xl border border-zinc-200 p-3 dark:border-white/10">
              {editingCompanyId === company.id ? (
                <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto_auto]">
                  <input className={inputClass} value={companyDraft.name} onChange={(e) => setCompanyDraft((draft) => ({ ...draft, name: e.target.value }))} />
                  <select className={inputClass} value={companyDraft.status} onChange={(e) => setCompanyDraft((draft) => ({ ...draft, status: e.target.value }))}>{COMPANY_STATUSES.map((status) => <option key={status}>{status}</option>)}</select>
                  <button type="button" onClick={() => saveCompany(company.id)} className={primaryButtonClass}><Check className="h-4 w-4" /></button>
                  <button type="button" onClick={() => setEditingCompanyId("")} className={secondaryButtonClass}><X className="h-4 w-4" /></button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-white">{company.name}</p>
                    <span className="badge mt-2 bg-cyan-500/10 text-cyan-500">{company.status}</span>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className={secondaryButtonClass} onClick={() => { setEditingCompanyId(company.id); setCompanyDraft({ name: company.name, status: company.status }); }}><Pencil className="h-4 w-4" /></button>
                    <button type="button" className={dangerButtonClass} onClick={() => runMutation(() => deleteInterviewCompany(company.id))}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card p-5">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          Interview Checklist
        </h2>
        <div className="space-y-3">
          {checklist.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-white/10">No checklist items are available yet.</p>}
          {checklist.map((item, index) => (
            <motion.button key={item.id} type="button" onClick={() => toggleChecklist(item)} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex w-full items-center justify-between rounded-xl border border-zinc-200 p-4 text-left transition-colors duration-300 hover:border-emerald-500/30 dark:border-white/10">
              <span className="text-sm">{item.task}</span>
              <span className={`badge ${item.completed ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"}`}>
                {item.completed ? "Completed" : "Pending"}
              </span>
            </motion.button>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
