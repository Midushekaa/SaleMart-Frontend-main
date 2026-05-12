import React from 'react';
import { ClipboardCheckIcon, TruckIcon, NavigationIcon, CheckCircleIcon, PackageIcon } from 'lucide-react';
interface DeliveryStatusBadgeProps {
  status: string;
}
export function DeliveryStatusBadge({
  status
}: DeliveryStatusBadgeProps) {
  const getStatusConfig = () => {
    switch (status) {
      case 'assigned':
        return {
          bg: 'bg-violet-100',
          text: 'text-violet-700',
          border: 'border-violet-200',
          icon: <ClipboardCheckIcon className="h-4 w-4" />,
          label: 'Driver Assigned',
          pulse: false
        };
      case 'shipped':
      case 'dispatched':
        return {
          bg: 'bg-cyan-100',
          text: 'text-cyan-700',
          border: 'border-cyan-200',
          icon: <TruckIcon className="h-4 w-4" />,
          label: 'Dispatched',
          pulse: false
        };
      case 'in-transit':
        return {
          bg: 'bg-teal-100',
          text: 'text-teal-700',
          border: 'border-teal-200',
          icon: <NavigationIcon className="h-4 w-4" />,
          label: 'In Transit',
          pulse: true
        };
      case 'delivered':
        return {
          bg: 'bg-emerald-100',
          text: 'text-emerald-700',
          border: 'border-emerald-200',
          icon: <CheckCircleIcon className="h-4 w-4" />,
          label: 'Delivered',
          pulse: false
        };
      default:
        return {
          bg: 'bg-slate-100',
          text: 'text-slate-700',
          border: 'border-slate-200',
          icon: <PackageIcon className="h-4 w-4" />,
          label: status.charAt(0).toUpperCase() + status.slice(1),
          pulse: false
        };
    }
  };
  const config = getStatusConfig();
  return <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border ${config.bg} ${config.text} ${config.border}`}>
      <div className="relative">
        {config.icon}
        {config.pulse && <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-500"></span>
          </span>}
      </div>
      <span className="text-sm font-bold tracking-wide">{config.label}</span>
    </div>;
}