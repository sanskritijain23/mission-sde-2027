import { useState } from "react";
import { motion } from "framer-motion";
import { FileText, Sparkles, Plus, Trash2 } from "lucide-react";

import ResumeScoreCard from "../components/ResumeScoreCard";
import ResumeSectionCard from "../components/ResumeSectionCard";
import ImprovementCard from "../components/ImprovementCard";
import PageState from "../components/PageState";
import { useApiView } from "../hooks/useApiView";
import {
  createResumeImprovement,
  createResumeSection,
  createResumeVersion,
  deleteResumeImprovement,
  deleteResumeSection,
  deleteResumeVersion,
  fetchResumeView,
  updateResumeProfile,
  updateResumeScores,
  updateResumeSection,
  updateResumeVersion,
} from "../services/dataService";

const FIELD_CLASS =
  "rounded-lg border border-zinc-200 bg-white/70 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5";
const SECTION_STATUSES = ["Complete", "Needs Improvement", "Pending"];
const VERSION_STATUSES = ["Active", "Draft", "Archived"];

export default function ResumeCenter() {
  const { data, status, error, refetch } = useApiView(fetchResumeView);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <ResumeCenterContent data={data} refetch={refetch} />}
    </PageState>
  );
}

function ResumeCenterContent({ data, refetch }) {
  const [error, setError] = useState("");
  const scores = data.scores || { overall: 0, ats: 0, impact: 0, completeness: 0 };
  const sections = Array.isArray(data.sections) ? data.sections : [];
  const improvements = Array.isArray(data.improvements) ? data.improvements : [];
  const versions = Array.isArray(data.versions) ? data.versions : [];

  const runMutation = async (fn) => {
    setError("");
    try {
      await fn();
      await refetch();
    } catch (err) {
      setError(err.message || "Resume update failed.");
    }
  };

  return (
    <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} className="space-y-8">
      <section className="glass-card gradient-border p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
            <FileText className="h-6 w-6 text-emerald-500"/>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Resume Center</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Optimize your resume, track ATS readiness and improve your profile.
            </p>
          </div>
        </div>
      </section>

      {error && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{error}</p>}

      <ProfileForm profile={data.profile || {}} skills={data.skills || []} onSave={(payload) => runMutation(() => updateResumeProfile(payload))} />

      <section>
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
          <Sparkles className="h-5 w-5 text-amber-500"/>
          Resume Health Score
        </h2>
        <ResumeScoreCard score={scores} />
        <ScoresForm scores={scores} onSave={(payload) => runMutation(() => updateResumeScores(payload))} />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Resume Breakdown</h2>
        <ResumeSectionCard sections={sections} />
        <SectionsEditor
          sections={sections}
          onCreate={(payload) => runMutation(() => createResumeSection(payload))}
          onUpdate={(id, payload) => runMutation(() => updateResumeSection(id, payload))}
          onDelete={(section) => {
            if (window.confirm(`Delete "${section.name}"?`)) runMutation(() => deleteResumeSection(section.id));
          }}
        />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Improvement Suggestions</h2>
        <ImprovementCard
          improvements={improvements}
          onDelete={(item) => runMutation(() => deleteResumeImprovement(item.id))}
        />
        <AddTextForm
          placeholder="Add an improvement suggestion"
          buttonLabel="Add Improvement"
          onSubmit={(text) => runMutation(() => createResumeImprovement({ text }))}
        />
      </section>

      <VersionsEditor
        versions={versions}
        onCreate={(payload) => runMutation(() => createResumeVersion(payload))}
        onUpdate={(id, payload) => runMutation(() => updateResumeVersion(id, payload))}
        onDelete={(version) => {
          if (window.confirm(`Delete "${version.name}"?`)) runMutation(() => deleteResumeVersion(version.id));
        }}
      />
    </motion.div>
  );
}

function ProfileForm({ profile, skills, onSave }) {
  const [form, setForm] = useState({
    fullName: profile.fullName || "",
    headline: profile.headline || "",
    email: profile.email || "",
    phone: profile.phone || "",
    location: profile.location || "",
    linkedinUrl: profile.linkedinUrl || "",
    githubUrl: profile.githubUrl || "",
    portfolioUrl: profile.portfolioUrl || "",
    summary: profile.summary || "",
    skills: (skills || []).join(", "),
  });

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      skills: form.skills.split(",").map((item) => item.trim()).filter(Boolean),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card grid gap-4 p-5">
      <h2 className="text-xl font-bold text-zinc-900 dark:text-white">Profile</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Input name="fullName" value={form.fullName} onChange={handleChange} placeholder="Full name" />
        <Input name="headline" value={form.headline} onChange={handleChange} placeholder="Headline" />
        <Input name="email" value={form.email} onChange={handleChange} placeholder="Resume email" />
        <Input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" />
        <Input name="location" value={form.location} onChange={handleChange} placeholder="Location" />
        <Input name="skills" value={form.skills} onChange={handleChange} placeholder="React, Node.js, PostgreSQL" />
        <Input name="linkedinUrl" value={form.linkedinUrl} onChange={handleChange} placeholder="LinkedIn URL" />
        <Input name="githubUrl" value={form.githubUrl} onChange={handleChange} placeholder="GitHub URL" />
        <Input name="portfolioUrl" value={form.portfolioUrl} onChange={handleChange} placeholder="Portfolio URL" />
      </div>
      <textarea name="summary" value={form.summary} onChange={handleChange} placeholder="Summary" className={`${FIELD_CLASS} min-h-24`} />
      <SubmitButton>Save Profile</SubmitButton>
    </form>
  );
}

function ScoresForm({ scores, onSave }) {
  const [form, setForm] = useState(scores);
  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: Number(e.target.value) }));
  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid gap-4 rounded-xl border border-zinc-200 p-4 dark:border-white/10 md:grid-cols-4">
      {["overall", "ats", "impact", "completeness"].map((key) => (
        <label key={key} className="grid gap-2 text-sm capitalize text-zinc-500">
          {key}: {form[key] ?? 0}%
          <input name={key} type="range" min="0" max="100" value={form[key] ?? 0} onChange={handleChange} />
        </label>
      ))}
      <div className="md:col-span-4">
        <SubmitButton>Save Scores</SubmitButton>
      </div>
    </form>
  );
}

function SectionsEditor({ sections, onCreate, onUpdate, onDelete }) {
  const [draft, setDraft] = useState({ name: "", status: "Pending", score: 0 });
  const updateDraft = (e) => setDraft((prev) => ({ ...prev, [e.target.name]: e.target.name === "score" ? Number(e.target.value) : e.target.value }));
  const create = (e) => {
    e.preventDefault();
    onCreate(draft);
    setDraft({ name: "", status: "Pending", score: 0 });
  };

  return (
    <div className="mt-4 grid gap-4">
      <form onSubmit={create} className="grid gap-3 rounded-xl border border-zinc-200 p-4 dark:border-white/10 md:grid-cols-[1fr_180px_160px_auto]">
        <Input name="name" value={draft.name} onChange={updateDraft} placeholder="Section name" required />
        <Select name="status" value={draft.status} onChange={updateDraft} options={SECTION_STATUSES} />
        <Input name="score" type="number" min="0" max="100" value={draft.score} onChange={updateDraft} />
        <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>
      {sections.map((section) => (
        <EditableSection key={section.id} section={section} onUpdate={onUpdate} onDelete={onDelete} />
      ))}
    </div>
  );
}

function EditableSection({ section, onUpdate, onDelete }) {
  const [form, setForm] = useState({ name: section.name, status: section.status, score: section.score });
  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.name === "score" ? Number(e.target.value) : e.target.value }));
  return (
    <div className="grid gap-3 rounded-xl border border-zinc-200 p-4 dark:border-white/10 md:grid-cols-[1fr_180px_120px_auto_auto]">
      <Input name="name" value={form.name} onChange={change} />
      <Select name="status" value={form.status} onChange={change} options={SECTION_STATUSES} />
      <Input name="score" type="number" min="0" max="100" value={form.score} onChange={change} />
      <button onClick={() => onUpdate(section.id, form)} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white">Save</button>
      <IconButton onClick={() => onDelete(section)} label="Delete section" />
    </div>
  );
}

function VersionsEditor({ versions, onCreate, onUpdate, onDelete }) {
  const [draft, setDraft] = useState({ name: "", version: "v1.0", status: "Draft" });
  const change = (e) => setDraft((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const create = (e) => {
    e.preventDefault();
    onCreate(draft);
    setDraft({ name: "", version: "v1.0", status: "Draft" });
  };

  return (
    <section className="glass-card p-5">
      <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">Resume Versions</h2>
      <form onSubmit={create} className="grid gap-3 md:grid-cols-[1fr_120px_160px_auto]">
        <Input name="name" value={draft.name} onChange={change} placeholder="Version name" required />
        <Input name="version" value={draft.version} onChange={change} required />
        <Select name="status" value={draft.status} onChange={change} options={VERSION_STATUSES} />
        <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {versions.length === 0 && <p className="text-sm text-zinc-500">No versions yet.</p>}
        {versions.map((version) => (
          <VersionRow key={version.id} version={version} onUpdate={onUpdate} onDelete={onDelete} />
        ))}
      </div>
    </section>
  );
}

function VersionRow({ version, onUpdate, onDelete }) {
  const [form, setForm] = useState({ name: version.name, version: version.version, status: version.status });
  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  return (
    <div className="grid gap-3 rounded-xl border border-zinc-200 p-4 dark:border-white/10 md:grid-cols-[1fr_120px_160px_auto_auto]">
      <Input name="name" value={form.name} onChange={change} />
      <Input name="version" value={form.version} onChange={change} />
      <Select name="status" value={form.status} onChange={change} options={VERSION_STATUSES} />
      <button onClick={() => onUpdate(version.id, form)} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white">Save</button>
      <IconButton onClick={() => onDelete(version)} label="Delete version" />
    </div>
  );
}

function AddTextForm({ placeholder, buttonLabel, onSubmit }) {
  const [text, setText] = useState("");
  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSubmit(text.trim());
    setText("");
  };
  return (
    <form onSubmit={submit} className="mt-4 flex gap-3">
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className={`${FIELD_CLASS} flex-1`} />
      <button className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white">{buttonLabel}</button>
    </form>
  );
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

function SubmitButton({ children }) {
  return <button className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600">{children}</button>;
}

function IconButton({ onClick, label }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex h-10 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-500/10 hover:text-red-500">
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
