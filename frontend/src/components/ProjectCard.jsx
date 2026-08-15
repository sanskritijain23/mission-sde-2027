import { motion } from "framer-motion";
import { Github, ExternalLink, CheckCircle2, Clock, Pencil, Trash2 } from "lucide-react";
import AnimatedProgressBar from "./AnimatedProgressBar";

function techLabel(item) {
  if (typeof item === "string") return item;
  return item?.name || item?.technology?.name || "";
}

export default function ProjectCard({ project, featured = false, onEdit, onDelete }) {
  const current = Number(project?.progress?.current ?? project?.progressCurrent ?? 0);
  const target = Number(project?.progress?.target ?? project?.progressTarget ?? 100);
  const percent = target > 0 ? Math.round((current / target) * 100) : 0;
  const tech = (project.tech || []).map(techLabel).filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-card p-6 transition-all hover:-translate-y-1 hover:border-emerald-500/30 ${
        featured ? "border border-emerald-500/20" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">{project.title}</h2>
          {project.description && (
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">{project.description}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`badge ${
              project.status === "Completed"
                ? "bg-emerald-500/10 text-emerald-500"
                : "bg-amber-500/10 text-amber-500"
            }`}
          >
            {project.status}
          </span>
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(project)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-emerald-500/10 hover:text-emerald-500"
              aria-label="Edit project"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(project)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-500/10 hover:text-red-500"
              aria-label="Delete project"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-2 flex justify-between text-sm">
          <span>Progress</span>
          <span>{percent}%</span>
        </div>
        <AnimatedProgressBar progress={percent} color="emerald" />
      </div>

      {featured && (
        <div className="mt-6 space-y-3 text-sm">
          {project.currentSprint && (
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-cyan-500" />
              <span><strong>Current Sprint:</strong> {project.currentSprint}</span>
            </div>
          )}

          {project.nextMilestone && (
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span><strong>Next Milestone:</strong> {project.nextMilestone}</span>
            </div>
          )}

          <TechList tech={tech} color="cyan" />

          <div className="flex flex-wrap gap-3">
            {project.githubUrl && <ProjectLink href={project.githubUrl} icon={Github} label="GitHub" />}
            {project.liveUrl && <ProjectLink href={project.liveUrl} icon={ExternalLink} label="Live Demo" />}
          </div>
        </div>
      )}

      {!featured && (
        <div className="mt-5">
          <TechList tech={tech} color="violet" />
        </div>
      )}
    </motion.div>
  );
}

function TechList({ tech, color }) {
  if (tech.length === 0) return null;
  const colorClass = color === "cyan" ? "bg-cyan-500/10 text-cyan-500" : "bg-violet-500/10 text-violet-500";
  return (
    <div>
      <p className="mb-2 font-medium">Tech Stack</p>
      <div className="flex flex-wrap gap-2">
        {tech.map((item, index) => (
          <span key={`${item}-${index}`} className={`badge ${colorClass}`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function ProjectLink({ href, icon: Icon, label }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-2 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-400 hover:bg-zinc-100 hover:shadow-sm dark:border-white/10 dark:hover:border-white/20 dark:hover:bg-white/5"
    >
      <Icon className="h-4 w-4" />
      {label}
    </a>
  );
}
