import { motion } from 'framer-motion';
import {
  Flame,
  Trophy,
  Zap,
  TrendingUp,
  Calendar,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import StatCard from '../components/StatCard';
import ProgressCard from '../components/ProgressCard';
import MissionCard from '../components/MissionCard';
import AchievementCard from '../components/AchievementCard';
import SkillCard from '../components/SkillCard';
import ContributionGraph from '../components/ContributionGraph';
import UpcomingDeadlinesCard from '../components/UpcomingDeadlinesCard';
import CurrentFocusCard from '../components/CurrentFocusCard';
import EngineeringJournalCard from '../components/EngineeringJournalCard';
import AnimatedProgressBar from '../components/AnimatedProgressBar';
import PageState from '../components/PageState';
import { useApiView } from '../hooks/useApiView';
import { fetchDashboardView } from '../services/dataService';
import { formatNumber } from '../utils/cn';
import { resolveIcon, resolveCategoryLabel } from '../utils/iconRegistry';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

export default function Dashboard() {
  const { data, status, error, refetch } = useApiView(fetchDashboardView);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <DashboardContent data={data} />}
    </PageState>
  );
}

function DashboardContent({ data }) {
  const {
    user,
    progressAreas,
    dailyMissions,
    achievements,
    weeklyActivity,
    contributionData,
    skills,
    currentFocus,
    engineeringJournal,
    upcomingDeadlines,
  } = data;
  const xpProgress = Math.round((user.xp / user.xpToNextLevel) * 100);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Hero Section */}
      <motion.section
        variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
        className="glass-card gradient-border relative overflow-hidden p-6 sm:p-8"
      >
        <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-sm font-medium text-emerald-500"
            >
              Welcome back, {user.name} 👋
            </motion.p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl lg:text-4xl dark:text-white">
              Day{' '}
              <span className="gradient-text font-mono">{user.currentDay}</span>{' '}
              of becoming a
              <br className="hidden sm:block" />
              Software Engineer
            </h1>
            <p className="mt-3 max-w-lg text-sm text-zinc-500 dark:text-zinc-400">
              Keep pushing forward. Every problem solved, every line of code, every concept
              mastered brings you closer to your goal.
            </p>
          </div>

          {/* Level Ring */}
          <div className="flex shrink-0 items-center gap-6">
            <div className="relative">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-zinc-200 dark:text-zinc-800"
                />
                <motion.circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="url(#levelGradient)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 52}`}
                  initial={{ strokeDashoffset: 2 * Math.PI * 52 }}
                  animate={{
                    strokeDashoffset:
                      2 * Math.PI * 52 * (1 - xpProgress / 100),
                  }}
                  transition={{ duration: 1.5, delay: 0.5, ease: 'easeOut' }}
                />
                <defs>
                  <linearGradient id="levelGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  Level
                </span>
                <span className="font-mono text-3xl font-bold text-zinc-900 dark:text-white">
                  {user.level}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* XP Bar */}
        <div className="relative mt-6">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-zinc-500 dark:text-zinc-400">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              {formatNumber(user.xp)} / {formatNumber(user.xpToNextLevel)} XP
            </span>
            <span className="font-mono text-emerald-500">{xpProgress}% to Level {user.level + 1}</span>
          </div>
          <AnimatedProgressBar progress={xpProgress} color="emerald" height="h-2.5" delay={0.3} />
        </div>
      </motion.section>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Streak"
          value={`${user.streak} days`}
          subValue={`Best: ${user.longestStreak} days`}
          icon={Flame}
          color="amber"
          delay={0.1}
        />
        <StatCard
          label="Total XP"
          value={formatNumber(user.xp)}
          subValue={`Level ${user.level}`}
          icon={Zap}
          color="emerald"
          delay={0.15}
        />
        <StatCard
          label="Overall Progress"
          value={`${user.overallProgress}%`}
          subValue="Across all areas"
          icon={TrendingUp}
          color="cyan"
          delay={0.2}
        />
        <StatCard
          label="Journey Day"
          value={user.currentDay}
          subValue="Since you started"
          icon={Calendar}
          color="violet"
          delay={0.25}
        />
      </div>

      {/* Progress Areas */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
              Growth Tracks
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Your progress across all learning areas
            </p>
          </div>
          <Trophy className="h-5 w-5 text-amber-500" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {progressAreas.map((area, index) => (
            <ProgressCard
              key={area.id}
              {...area}
              icon={resolveIcon(area.icon)}
              delay={0.1 + index * 0.08}
            />
          ))}
        </div>
      </section>

      {/* Two Column: Missions + Activity Chart */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Missions */}
        <section>
          <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
            Today&apos;s Missions
          </h2>
          <div className="space-y-3">
            {dailyMissions.map((mission, index) => (
              <MissionCard
                key={mission.id}
                {...mission}
                category={resolveCategoryLabel(mission.category)}
                delay={0.1 + index * 0.05}
              />
            ))}
          </div>
        </section>

        {/* Weekly Activity Chart */}
        <section>
          <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
            Weekly Activity
          </h2>
          <div className="glass-card p-5">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={weeklyActivity}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#a1a1aa', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  width={30}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(20, 20, 28, 0.9)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#colorHours)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
      
      {/* Current Focus */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
          Current Focus
        </h2>

        <CurrentFocusCard currentFocus={currentFocus} />
      </section>
      
      {/* Engineering Journal */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
          Engineering Journal
        </h2>

        <EngineeringJournalCard engineeringJournal={engineeringJournal} />
      </section>

      {/* Upcoming Deadlines */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
          Upcoming Deadlines
        </h2>

        <UpcomingDeadlinesCard upcomingDeadlines={upcomingDeadlines} />
      </section>

      {/* Contribution Graph */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
          Activity Heatmap
        </h2>
        <div className="glass-card p-5">
          <ContributionGraph data={contributionData} />
        </div>
      </section>

      {/* Skills + Achievements */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
            Skill Mastery
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {skills.map((skill, index) => (
              <SkillCard key={`${skill.name}-${index}`} {...skill} delay={0.05 + index * 0.04} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
            Achievements
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
            {achievements.map((achievement, index) => (
              <AchievementCard
                key={achievement.id}
                {...achievement}
                delay={0.05 + index * 0.04}
              />
            ))}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
