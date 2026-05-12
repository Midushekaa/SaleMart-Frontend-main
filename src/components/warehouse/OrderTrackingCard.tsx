import React from 'react';
import { motion } from 'framer-motion';
import { NavigationIcon, CheckCircle2Icon, TruckIcon } from 'lucide-react';
import { type Order, type Driver, type OrderStatus } from '../../types/domain';
import { StatusBadge } from '../shared/StatusBadge';
interface OrderTrackingCardProps {
  order: Order;
  driver?: Driver;
  onTrack: (orderId: string) => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onReassign: (orderId: string) => void;
  index: number;
}
export function OrderTrackingCard({
  order,
  driver,
  onTrack,
  onUpdateStatus,
  onReassign,
  index
}: OrderTrackingCardProps) {
  const isDelivered = order.status === 'delivered';
  const canTrack = ['assigned', 'shipped', 'in-transit'].includes(order.status) && driver?.status === 'on-delivery';
  return <motion.div initial={{
    opacity: 0,
    y: 12
  }} animate={{
    opacity: 1,
    y: 0
  }} transition={{
    duration: 0.3,
    delay: index * 0.05
  }} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-bold text-purple-700">
            {order.id}
          </span>
          <StatusBadge status={order.status} />
        </div>
        <span className="text-xs font-medium text-slate-500 bg-slate-50 px-2 py-1 rounded-md">
          {order.date}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5 flex-1">
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Customer Details
          </p>
          <p className="text-sm font-bold text-slate-900 truncate">
            {order.customerName}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {order.rdcSource}
          </p>
        </div>

        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Assigned Driver
          </p>
          {driver ? <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 text-xs font-bold flex-shrink-0">
                {driver.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {driver.name}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {driver.phone} â€¢ {driver.vehicleId}
                </p>
              </div>
            </div> : <p className="text-sm text-slate-500 italic">No driver assigned</p>}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Amount
          </span>
          <span className="text-lg font-extrabold text-slate-900">
            â‚±{order.total.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isDelivered ? <div className="flex items-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-100">
              <CheckCircle2Icon className="h-4 w-4" />
              <span className="text-sm font-bold">Completed</span>
            </div> : <>
              {order.status === 'assigned' && <>
                  <button onClick={() => onUpdateStatus(order.id, 'shipped')} className="px-3 py-2 text-xs font-bold rounded-lg bg-cyan-50 text-cyan-700 hover:bg-cyan-100 transition-colors border border-cyan-100">
                    Dispatch
                  </button>
                  <button onClick={() => onReassign(order.id)} className="px-3 py-2 text-xs font-bold rounded-lg bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors border border-slate-200">
                    Reassign
                  </button>
                </>}
              {order.status === 'shipped' && <button onClick={() => onUpdateStatus(order.id, 'in-transit')} className="px-3 py-2 text-xs font-bold rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors border border-purple-100">
                  In Transit
                </button>}
              {order.status === 'in-transit' && <button onClick={() => onUpdateStatus(order.id, 'delivered')} className="px-3 py-2 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors border border-emerald-100">
                  Deliver
                </button>}

              {canTrack ? <button onClick={() => onTrack(order.id)} className="px-4 py-2 text-sm font-bold rounded-lg bg-violet-600 text-white hover:bg-violet-700 transition-colors flex items-center gap-2 shadow-sm">
                  <NavigationIcon className="h-4 w-4" /> Track Order
                </button> : <button disabled className="px-4 py-2 text-sm font-bold rounded-lg bg-slate-100 text-slate-400 cursor-not-allowed flex items-center gap-2">
                  <TruckIcon className="h-4 w-4" /> Track Order
                </button>}
            </>}
        </div>
      </div>
    </motion.div>;
}
