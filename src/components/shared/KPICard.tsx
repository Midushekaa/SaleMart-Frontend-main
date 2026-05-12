import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUpIcon, TrendingDownIcon, BoxIcon } from 'lucide-react';
interface KPICardProps {
  title: string;
  value: string;
  change?: string;
  trend?: 'up' | 'down';
  icon: BoxIcon;
  color: 'teal' | 'blue' | 'amber' | 'red' | 'violet' | 'emerald' | 'slate' | 'purple';
  index?: number;
}
const colorMap = {
  teal: {
    bg: 'bg-teal-50',
    icon: 'text-teal-600',
    border: 'border-teal-100'
  },
  blue: {
    bg: 'bg-blue-50',
    icon: 'text-blue-600',
    border: 'border-blue-100'
  },
  amber: {
    bg: 'bg-amber-50',
    icon: 'text-amber-600',
    border: 'border-amber-100'
  },
  red: {
    bg: 'bg-red-50',
    icon: 'text-red-600',
    border: 'border-red-100'
  },
  violet: {
    bg: 'bg-violet-50',
    icon: 'text-violet-600',
    border: 'border-violet-100'
  },
  emerald: {
    bg: 'bg-emerald-50',
    icon: 'text-emerald-600',
    border: 'border-emerald-100'
  },
  slate: {
    bg: 'bg-slate-50',
    icon: 'text-slate-600',
    border: 'border-slate-100'
  },
  purple: {
    bg: 'bg-purple-50',
    icon: 'text-purple-600',
    border: 'border-purple-100'
  }
};
export function KPICard({
  title,
  value,
  change,
  trend,
  icon: Icon,
  color,
  index = 0
}: KPICardProps) {
  const colors = colorMap[color];
  return <motion.div initial={{
    opacity: 0,
    y: 20
  }} animate={{
    opacity: 1,
    y: 0
  }} transition={{
    duration: 0.4,
    delay: index * 0.08,
    ease: [0.25, 0.46, 0.45, 0.94]
  }} className={`bg-white rounded-xl border ${colors.border} p-5 shadow-sm`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-500 truncate">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
          {change && <div className="flex items-center gap-1 mt-2">
              {trend === 'up' ? <TrendingUpIcon className="h-3.5 w-3.5 text-emerald-500" /> : <TrendingDownIcon className="h-3.5 w-3.5 text-red-500" />}
              <span className={`text-xs font-medium ${trend === 'up' ? 'text-emerald-600' : 'text-red-600'}`}>
                {change}
              </span>
              <span className="text-xs text-slate-400">vs last month</span>
            </div>}
        </div>
        <div className={`${colors.bg} rounded-lg p-2.5 flex-shrink-0`}>
          <Icon className={`h-5 w-5 ${colors.icon}`} />
        </div>
      </div>
    </motion.div>;
}