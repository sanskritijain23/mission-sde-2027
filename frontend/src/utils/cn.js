export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function formatNumber(num) {
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}k`;
  }
  return num.toLocaleString();
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getProgressColor(progress) {
  if (progress >= 80) return 'emerald';
  if (progress >= 50) return 'cyan';
  if (progress >= 25) return 'amber';
  return 'rose';
}
