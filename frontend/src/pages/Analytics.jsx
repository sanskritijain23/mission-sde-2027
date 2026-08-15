import { motion } from "framer-motion";
import {
  BarChart3,
  Flame,
  Code2,
  Trophy,
  TrendingUp,
} from "lucide-react";

import StatCard from "../components/StatCard";
import ProgressCard from "../components/ProgressCard";
import AchievementCard from "../components/AchievementCard";
import AnimatedProgressBar from "../components/AnimatedProgressBar";
import PageState from "../components/PageState";
import { useApiView } from "../hooks/useApiView";
import { fetchAnalyticsView } from "../services/dataService";
import { resolveIcon } from "../utils/iconRegistry";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";


export default function Analytics() {
  const { data, status, error, refetch } = useApiView(fetchAnalyticsView);

  return (
    <PageState status={status} error={error} onRetry={refetch}>
      {data && <AnalyticsContent data={data} />}
    </PageState>
  );
}

function AnalyticsContent({ data }) {
  const {
    dsaProgress,
    streak,
    overallGrowth,
    growthTracks,
    weeklyActivity,
    skillMastery,
    achievements,
  } = data;

  return (

    <motion.div
      initial={{opacity:0,y:20}}
      animate={{opacity:1,y:0}}
      className="space-y-8"
    >


      {/* Header */}

      <section className="glass-card gradient-border p-6">

        <div className="flex items-center gap-3">

          <BarChart3 className="h-8 w-8 text-emerald-500"/>

          <div>

            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">
              Engineering Analytics
            </h1>

            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Data driven insights into your SDE preparation journey.
            </p>

          </div>

        </div>

      </section>




      {/* Quick Stats */}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">


        <StatCard
          label="LeetCode Solved"
          value={dsaProgress.totalSolved}
          subValue={`Goal ${dsaProgress.goal.target}`}
          icon={Code2}
          color="emerald"
        />


        <StatCard
          label="Current Streak"
          value={`${streak.current} days`}
          subValue="Consistency"
          icon={Flame}
          color="amber"
        />


        <StatCard
          label="Achievements"
          value={achievements.unlockedCount}
          subValue="Unlocked badges"
          icon={Trophy}
          color="violet"
        />


        <StatCard
          label="Overall Growth"
          value={`${overallGrowth}%`}
          subValue="Across tracks"
          icon={TrendingUp}
          color="cyan"
        />


      </div>





      {/* Growth Tracks */}

      <section>

        <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">
          Growth Tracks
        </h2>


        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">


          {
            growthTracks.map((area,index)=>(

              <ProgressCard
                key={area.id}
                title={area.title}
                progress={area.progress.target > 0 ? Math.round((area.progress.current / area.progress.target) * 100) : 0}
                icon={resolveIcon(area.icon)}
                color={area.color || "emerald"}
                delay={index*0.08}
              />

            ))
          }


        </div>


      </section>





      {/* Weekly Activity */}


      <section>

        <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">
          Weekly Activity
        </h2>


        <div className="glass-card p-5">


          <ResponsiveContainer width="100%" height={260}>


            <AreaChart data={weeklyActivity}>


              <defs>

                <linearGradient
                  id="analyticsHours"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >

                  <stop
                    offset="5%"
                    stopColor="#10b981"
                    stopOpacity={0.3}
                  />

                  <stop
                    offset="95%"
                    stopColor="#10b981"
                    stopOpacity={0}
                  />

                </linearGradient>


              </defs>


              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
              />


              <YAxis
                axisLine={false}
                tickLine={false}
              />


              <Tooltip/>


              <Area
                type="monotone"
                dataKey="hours"
                stroke="#10b981"
                fill="url(#analyticsHours)"
              />


            </AreaChart>


          </ResponsiveContainer>


        </div>


      </section>







      {/* Skill Mastery */}


      <section>


        <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">
          Skill Mastery
        </h2>



        <div className="grid gap-4 md:grid-cols-2">


        {
          skillMastery.map((skill, index)=>(
            
            <div
              key={`${skill.name}-${index}`}
              className="glass-card p-5"
            >

              <div className="flex justify-between mb-2">

                <span className="font-medium">
                  {skill.name}
                </span>


                <span className="text-emerald-500">
                  {skill.level}%
                </span>


              </div>


              <AnimatedProgressBar
                progress={skill.level}
                color="emerald"
              />


            </div>


          ))
        }


        </div>


      </section>







      {/* Achievements */}


      <section>


        <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">
          Achievements Timeline
        </h2>


        <div className="grid gap-4 grid-cols-2 md:grid-cols-4">


        {
          achievements.items.map((achievement,index)=>(

            <AchievementCard
              key={achievement.id}
              {...achievement}
              delay={index*0.1}
            />

          ))
        }


        </div>


      </section>



    </motion.div>

  );

}
