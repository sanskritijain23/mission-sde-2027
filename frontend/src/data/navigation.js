import {
  LayoutDashboard,
  Target,
  Code2,
  Map,
  BookOpen,
  FolderKanban,
  FileText,
  Swords,
  BarChart3,
  CalendarDays,
  Settings,
} from 'lucide-react';

export const navigation = [
  { id: 'dashboard', label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { id: 'daily-mission', label: 'Daily Mission', path: '/daily-mission', icon: Target },
  { id: 'dsa-journey', label: 'DSA Journey', path: '/dsa-journey', icon: Code2 },
  { id: 'development-roadmap', label: 'Development Roadmap', path: '/development-roadmap', icon: Map },
  { id: 'cs-core-academy', label: 'CS Core Academy', path: '/cs-core-academy', icon: BookOpen },
  { id: 'project-lab', label: 'Project Lab', path: '/project-lab', icon: FolderKanban },
  { id: 'resume-center', label: 'Resume Center', path: '/resume-center', icon: FileText },
  { id: 'interview-arena', label: 'Interview Arena', path: '/interview-arena', icon: Swords },
  { id: 'analytics', label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { id: 'deadlines', label: 'Deadlines', path: '/deadlines', icon: CalendarDays },
  { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
];
