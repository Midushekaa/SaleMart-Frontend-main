import React from 'react';
import { XIcon, MapPinIcon, PhoneIcon, ClockIcon, CheckCircle2Icon, NavigationIcon, PackageIcon } from 'lucide-react';
import { type Order, type Driver } from '../../types/domain';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';
interface TrackingPanelProps {
  order: Order;
  driver: Driver;
  etaMins: number;
  distanceRemaining: number;
  isDelivered: boolean;
  onClose: () => void;
}
export function TrackingPanel({
  order,
  driver,
  etaMins,
  distanceRemaining,
  isDelivered,
  onClose
}: TrackingPanelProps) {
  return <div className="w-full lg:w-96 bg-white border-r border-slate-200 flex flex-col h-full z-10 relative">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-violet-100 flex items-center justify-center">
            <NavigationIcon className="h-5 w-5 text-violet-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Live Tracking</h2>
            <p className="text-xs font-mono font-semibold text-slate-500">
              {order.id}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors">
          <XIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Status & ETA */}
        <div className="space-y-4">
          <DeliveryStatusBadge status={order.status} />

          {isDelivered ? <div className="bg-emerald-50 rounded-xl p-5 border border-emerald-100 flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <CheckCircle2Icon className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-900">
                  Delivery Complete
                </p>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Package successfully delivered to customer.
                </p>
              </div>
            </div> : <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Estimated Arrival
              </p>
              <div className="flex items-end gap-2 mb-3">
                <span className="text-4xl font-extrabold text-slate-900 tracking-tight">
                  {etaMins > 0 ? `${etaMins} min` : 'Arriving'}
                </span>
              </div>
              <div className="flex items-center gap-4 text-sm font-medium text-slate-600">
                <div className="flex items-center gap-1.5">
                  <MapPinIcon className="h-4 w-4 text-slate-400" />
                  {distanceRemaining.toFixed(1)} km left
                </div>
                <div className="flex items-center gap-1.5">
                  <ClockIcon className="h-4 w-4 text-slate-400" />
                  {new Date(Date.now() + etaMins * 60000).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
              })}
                </div>
              </div>
            </div>}
        </div>

        {/* Driver Info */}
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
            Assigned Driver
          </h3>
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="relative">
              <div className="h-12 w-12 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-lg">
                {driver.name.charAt(0)}
              </div>
              <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-emerald-500 border-2 border-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {driver.name}
              </p>
              <p className="text-xs text-slate-500 truncate mb-1">
                {driver.vehicleId} â€¢ {driver.licenseNo}
              </p>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <PhoneIcon className="h-3 w-3 text-slate-400" />
                {driver.phone}
              </div>
            </div>
          </div>
        </div>

        {/* Delivery Details */}
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
            Delivery Route
          </h3>
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-4">
            <div className="flex gap-3">
              <div className="mt-1">
                <div className="h-2.5 w-2.5 rounded-full bg-violet-500 ring-4 ring-violet-50" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Origin
                </p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {order.rdcSource}
                </p>
              </div>
            </div>
            <div className="ml-1.5 w-0.5 h-6 bg-slate-200" />
            <div className="flex gap-3">
              <div className="mt-1">
                <div className="h-2.5 w-2.5 rounded-full bg-rose-500 ring-4 ring-rose-50" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Destination
                </p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {order.customerName}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Metro Manila</p>
              </div>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
            Order Summary
          </h3>
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <div className="space-y-3">
              {order.items.map((item, idx) => <div key={idx} className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <PackageIcon className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                    <p className="text-sm font-medium text-slate-700 truncate">
                      {item.productName}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-slate-900 flex-shrink-0">
                    x{item.quantity}
                  </span>
                </div>)}
            </div>
          </div>
        </div>
      </div>
    </div>;
}
