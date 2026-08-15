import { useState } from "react";
import { motion } from "framer-motion";
import { FolderKanban, Code2, Plus, X } from "lucide-react";

import ProjectCard from "../components/ProjectCard";
import PageState from "../components/PageState";
import { useApiView } from "../hooks/useApiView";
import {
  createProject,
  deleteProject,
  fetchProjectLabView,
  updateProject,
} from "../services/dataService";

const EMPTY_FORM = {
  title: "",
  description: "",
  status: "Planned",
  progressCurrent: 0,
  tech: "",
  githubUrl: "",
  liveUrl: "",
  isFeatured: false,
  version: "",
  currentSprint: "",
  nextMilestone: "",
};
const FIELD_CLASS =
  "rounded-lg border border-zinc-200 bg-white/70 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 dark:border-white/10 dark:bg-white/5";

export default function ProjectLab() {
  const { data, status, error, refetch } = useApiView(fetchProjectLabView);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <ProjectLabContent data={data} refetch={refetch} />}
    </PageState>
  );
}

function ProjectLabContent({ data, refetch }) {
  const allProjects = Array.isArray(data.projects) ? data.projects : [];
  const learningStack = Array.isArray(data.learningStack) ? data.learningStack : [];
  const featuredProject = allProjects.find((p) => p.isFeatured) || allProjects[0] || null;
  const projects = allProjects.filter((p) => p.id !== featuredProject?.id);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const handleSaved = async () => {
    setEditing(null);
    setError("");
    await refetch();
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete "${project.title}"?`)) return;
    try {
      await deleteProject(project.id);
      await refetch();
    } catch (err) {
      setError(err.message || "Project could not be deleted.");
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <section className="glass-card gradient-border p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <FolderKanban className="h-8 w-8 text-emerald-500" />
            <div>
              <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Project Lab</h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Build, track and showcase your software engineering projects.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditing({ mode: "create", project: null })}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" />
            Add Project
          </button>
        </div>
      </section>

      {error && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{error}</p>}

      {editing && (
        <ProjectForm
          project={editing.project}
          onCancel={() => setEditing(null)}
          onSaved={handleSaved}
          onError={setError}
        />
      )}

      {allProjects.length === 0 ? (
        <section className="glass-card p-8 text-center">
          <FolderKanban className="mx-auto h-8 w-8 text-emerald-500" />
          <h2 className="mt-3 text-xl font-bold text-zinc-900 dark:text-white">No projects yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
            Start with the first portfolio project you want to build or track.
          </p>
          <button
            type="button"
            onClick={() => setEditing({ mode: "create", project: null })}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4" />
            Add Project
          </button>
        </section>
      ) : (
        <>
          {featuredProject && (
            <section>
              <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">Featured Project</h2>
              <ProjectCard
                project={featuredProject}
                featured
                onEdit={(project) => setEditing({ mode: "edit", project })}
                onDelete={handleDelete}
              />
            </section>
          )}

          <section>
            <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">Other Projects</h2>
            <div className="grid gap-5 md:grid-cols-2">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onEdit={(item) => setEditing({ mode: "edit", project: item })}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </section>
        </>
      )}

      <section className="glass-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Code2 className="h-5 w-5 text-cyan-500" />
          <h2 className="text-xl font-bold">Current Learning Stack</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          {learningStack.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">No learning stack items yet.</p>
          ) : (
            learningStack.map((skill) => {
              const label = typeof skill === "string" ? skill : skill?.name;
              return label ? (
                <span key={skill.id || label} className="badge bg-cyan-500/10 text-cyan-500">
                  {label}
                </span>
              ) : null;
            })
          )}
        </div>
      </section>
    </motion.div>
  );
}

function ProjectForm({ project, onCancel, onSaved, onError }) {
  const [form, setForm] = useState(projectToForm(project));
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    onError("");
    try {
      const payload = formToPayload(form);
      if (project?.id) await updateProject(project.id, payload);
      else await createProject(payload);
      await onSaved();
    } catch (err) {
      onError(formatProjectSaveError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card grid gap-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{project ? "Edit Project" : "Add Project"}</h2>
        <button type="button" onClick={onCancel} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Input name="title" value={form.title} onChange={handleChange} placeholder="Project title" required />
        <Select name="status" value={form.status} onChange={handleChange} options={["Planned", "Building", "In Progress", "Completed"]} />
        <Input name="tech" value={form.tech} onChange={handleChange} placeholder="React, Node.js, PostgreSQL" />
        <Input name="version" value={form.version} onChange={handleChange} placeholder="v0.1.0" />
        <Input name="githubUrl" value={form.githubUrl} onChange={handleChange} placeholder="https://github.com/user/repo" />
        <Input name="liveUrl" value={form.liveUrl} onChange={handleChange} placeholder="https://project.example.com" />
      </div>
      <textarea name="description" value={form.description} onChange={handleChange} placeholder="Description" className={`${FIELD_CLASS} min-h-24`} />
      <div className="grid gap-4 md:grid-cols-2">
        <Input name="currentSprint" value={form.currentSprint} onChange={handleChange} placeholder="Current sprint" />
        <Input name="nextMilestone" value={form.nextMilestone} onChange={handleChange} placeholder="Next milestone" />
      </div>
      <label className="grid gap-2 text-sm text-zinc-500">
        Progress: {form.progressCurrent}%
        <input name="progressCurrent" type="range" min="0" max="100" value={form.progressCurrent} onChange={handleChange} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input name="isFeatured" type="checkbox" checked={form.isFeatured} onChange={handleChange} />
        Featured project
      </label>
      <button disabled={saving} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60">
        {saving ? "Saving..." : "Save Project"}
      </button>
    </form>
  );
}

function projectToForm(project) {
  if (!project) return EMPTY_FORM;
  return {
    ...EMPTY_FORM,
    title: project.title || "",
    description: project.description || "",
    status: project.status || "Planned",
    progressCurrent: project.progress?.current ?? 0,
    tech: (project.tech || []).map((item) => (typeof item === "string" ? item : item?.name)).filter(Boolean).join(", "),
    githubUrl: project.githubUrl || "",
    liveUrl: project.liveUrl || "",
    isFeatured: Boolean(project.isFeatured),
    version: project.version || "",
    currentSprint: project.currentSprint || "",
    nextMilestone: project.nextMilestone || "",
  };
}

function formToPayload(form) {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    status: form.status,
    progressCurrent: Number(form.progressCurrent),
    tech: form.tech.split(",").map((item) => item.trim()).filter(Boolean),
    githubUrl: normalizeUrl(form.githubUrl),
    liveUrl: normalizeUrl(form.liveUrl),
    isFeatured: form.isFeatured,
    version: form.version.trim(),
    currentSprint: form.currentSprint.trim(),
    nextMilestone: form.nextMilestone.trim(),
  };
}

function normalizeUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function formatProjectSaveError(err) {
  if (Array.isArray(err?.details) && err.details.length > 0) {
    const detail = err.details.map((item) => `${item.field}: ${item.message}`).join("; ");
    return `${err.message || "Project could not be saved."} (${detail})`;
  }
  return err.message || "Project could not be saved.";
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
