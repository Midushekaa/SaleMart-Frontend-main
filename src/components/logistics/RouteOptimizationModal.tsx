import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { XIcon, ZapIcon, MapPinIcon, ClockIcon, FuelIcon, LeafIcon, CheckCircleIcon, ArrowRightIcon, TruckIcon, NavigationIcon, Loader2Icon, SparklesIcon, RouteIcon } from 'lucide-react';
import { type RouteOptimizationResult, type RouteWaypoint } from '../../hooks/useAppState';
interface RouteOptimizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'single' | 'all';
  selectedRouteId?: string;
  onOptimize: (routeIds?: string[]) => Promise<RouteOptimizationResult[]>;
  onAccept: (routeIds: string[]) => Promise<void> | void;
}
const OPTIMIZATION_STEPS = [{
  label: 'Analyzing routes',
  icon: RouteIcon
}, {
  label: 'Calculating distances',
  icon: MapPinIcon
}, {
  label: 'Optimizing stop order',
  icon: ZapIcon
}, {
  label: 'Finalizing results',
  icon: CheckCircleIcon
}];
export function RouteOptimizationModal({
  isOpen,
  onClose,
  mode,
  selectedRouteId,
  onOptimize,
  onAccept
}: RouteOptimizationModalProps) {
  const [phase, setPhase] = useState<'optimizing' | 'results'>('optimizing');
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<RouteOptimizationResult[]>([]);
  const [selectedResultIndex, setSelectedResultIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const runOptimization = useCallback(() => {
    setPhase('optimizing');
    setCurrentStep(0);
    setProgress(0);
    setResults([]);
    setSelectedResultIndex(0);
    setErrorMessage('');
    let step = 0;
    const stepInterval = setInterval(() => {
      step++;
      if (step < OPTIMIZATION_STEPS.length) {
        setCurrentStep(step);
      }
    }, 750);
    let prog = 0;
    const progressInterval = setInterval(() => {
      prog += 2;
      if (prog <= 100) {
        setProgress(prog);
      }
    }, 55);
    window.setTimeout(async () => {
      clearInterval(stepInterval);
      clearInterval(progressInterval);
      setProgress(100);
      setCurrentStep(OPTIMIZATION_STEPS.length - 1);
      try {
        const routeIds = mode === 'single' && selectedRouteId ? [selectedRouteId] : undefined;
        const optimizationResults = await onOptimize(routeIds);
        setResults(optimizationResults);
        setPhase('results');
      } catch {
        setErrorMessage('Unable to calculate optimized routes right now. Please try again.');
      }
    }, 3000);
  }, [mode, onOptimize, selectedRouteId]);
  useEffect(() => {
    if (isOpen) {
      runOptimization();
    }
    return () => {
      setPhase('optimizing');
      setCurrentStep(0);
      setProgress(0);
    };
  }, [isOpen, runOptimization]);
  const handleAccept = async () => {
    const routeIds = results.map((r) => r.routeId);
    if (!routeIds.length) {
      onClose();
      return;
    }
    setIsApplying(true);
    await onAccept(routeIds);
    setIsApplying(false);
    onClose();
  };
  const totalSavings = results.reduce((acc, r) => ({
    distance: acc.distance + (r.originalDistance - r.optimizedDistance),
    time: acc.time + (r.originalTime - r.optimizedTime),
    fuel: acc.fuel + r.fuelSaved,
    co2: acc.co2 + r.co2Reduced
  }), {
    distance: 0,
    time: 0,
    fuel: 0,
    co2: 0
  });
  const activeResult = results[selectedResultIndex];
  if (!isOpen) return null;
  return <AnimatePresence>
      {isOpen && <>
          <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50" onClick={onClose} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{
          opacity: 0,
          scale: 0.92,
          y: 20
        }} animate={{
          opacity: 1,
          scale: 1,
          y: 0
        }} exit={{
          opacity: 0,
          scale: 0.92,
          y: 20
        }} transition={{
          duration: 0.4,
          ease: [0.23, 1, 0.32, 1]
        }} className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-500/20">
                    <ZapIcon className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Route Optimization
                    </h2>
                    <p className="text-xs text-slate-500">
                      {mode === 'all' ? 'Optimizing all active routes' : `Optimizing route ${selectedRouteId}`}
                    </p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors" aria-label="Close modal">
                  <XIcon className="h-5 w-5" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6">
                <AnimatePresence mode="wait">
                  {phase === 'optimizing' ? <OptimizingPhase key="optimizing" currentStep={currentStep} progress={progress} mode={mode} /> : <ResultsPhase key="results" results={results} activeResult={activeResult} selectedResultIndex={selectedResultIndex} onSelectResult={setSelectedResultIndex} totalSavings={totalSavings} mode={mode} />}
                </AnimatePresence>
                {errorMessage && <p className="mt-4 text-sm text-red-600">{errorMessage}</p>}
              </div>

              {/* Footer */}
              {phase === 'results' && <motion.div initial={{
            opacity: 0,
            y: 10
          }} animate={{
            opacity: 1,
            y: 0
          }} transition={{
            delay: 0.3
          }} className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    {results.length} route{results.length !== 1 ? 's' : ''}{' '}
                    optimized • Save{' '}
                    <span className="font-semibold text-emerald-600">
                      ₱{totalSavings.fuel.toLocaleString()}
                    </span>{' '}
                    in fuel costs
                  </p>
                  <div className="flex gap-2">
                    <button onClick={onClose} className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors">
                      Discard
                    </button>
                    <button onClick={handleAccept} disabled={isApplying || results.length === 0} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors flex items-center gap-2 shadow-lg shadow-teal-600/20 disabled:bg-slate-300 disabled:shadow-none">
                      <CheckCircleIcon className="h-4 w-4" />
                      {isApplying ? 'Applying...' : 'Apply Optimization'}
                    </button>
                  </div>
                </motion.div>}
            </motion.div>
          </div>
        </>}
    </AnimatePresence>;
}
/* ─── Optimizing Phase ─── */
function OptimizingPhase({
  currentStep,
  progress,
  mode




}: {currentStep: number;progress: number;mode: 'single' | 'all';}) {
  return <motion.div initial={{
    opacity: 0
  }} animate={{
    opacity: 1
  }} exit={{
    opacity: 0,
    y: -10
  }} className="flex flex-col items-center justify-center py-12">
      <motion.div animate={{
      rotate: 360
    }} transition={{
      duration: 2,
      repeat: Infinity,
      ease: 'linear'
    }} className="h-16 w-16 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center mb-6 shadow-xl shadow-teal-500/30">
        <Loader2Icon className="h-8 w-8 text-white" />
      </motion.div>

      <h3 className="text-lg font-bold text-slate-900 mb-1">
        Optimizing {mode === 'all' ? 'All Routes' : 'Route'}
      </h3>
      <p className="text-sm text-slate-500 mb-8">
        Our algorithm is finding the most efficient delivery paths
      </p>

      {/* Progress Bar */}
      <div className="w-full max-w-md mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-600">Progress</span>
          <span className="text-xs font-bold text-teal-600">{progress}%</span>
        </div>
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <motion.div className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full" initial={{
          width: 0
        }} animate={{
          width: `${progress}%`
        }} transition={{
          duration: 0.3
        }} />
        </div>
      </div>

      {/* Steps */}
      <div className="w-full max-w-sm space-y-3">
        {OPTIMIZATION_STEPS.map((step, i) => {
        const StepIcon = step.icon;
        const isActive = i === currentStep;
        const isDone = i < currentStep;
        return <motion.div key={step.label} initial={{
          opacity: 0,
          x: -10
        }} animate={{
          opacity: 1,
          x: 0
        }} transition={{
          delay: i * 0.1
        }} className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${isActive ? 'bg-teal-50 border border-teal-200' : isDone ? 'bg-emerald-50/50' : 'bg-slate-50'}`}>
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isActive ? 'bg-teal-500 text-white' : isDone ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400'}`}>
                {isDone ? <CheckCircleIcon className="h-4 w-4" /> : <StepIcon className="h-4 w-4" />}
              </div>
              <span className={`text-sm font-medium ${isActive ? 'text-teal-700' : isDone ? 'text-emerald-700' : 'text-slate-400'}`}>
                {step.label}
              </span>
              {isActive && <motion.div animate={{
            opacity: [0.4, 1, 0.4]
          }} transition={{
            duration: 1.2,
            repeat: Infinity
          }} className="ml-auto h-2 w-2 rounded-full bg-teal-500" />}
            </motion.div>;
      })}
      </div>
    </motion.div>;
}
/* ─── Results Phase ─── */
function ResultsPhase({
  results,
  activeResult,
  selectedResultIndex,
  onSelectResult,
  totalSavings,
  mode












}: {results: RouteOptimizationResult[];activeResult: RouteOptimizationResult | undefined;selectedResultIndex: number;onSelectResult: (i: number) => void;totalSavings: {distance: number;time: number;fuel: number;co2: number;};mode: 'single' | 'all';}) {
  return <motion.div initial={{
    opacity: 0,
    y: 10
  }} animate={{
    opacity: 1,
    y: 0
  }} transition={{
    duration: 0.4
  }}>
      {/* Success Banner */}
      <motion.div initial={{
      opacity: 0,
      scale: 0.95
    }} animate={{
      opacity: 1,
      scale: 1
    }} transition={{
      delay: 0.1
    }} className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200 p-4 mb-6 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-emerald-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/20">
          <SparklesIcon className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-emerald-800">
            Optimization Complete!
          </p>
          <p className="text-xs text-emerald-600">
            Found improvements for {results.length} route
            {results.length !== 1 ? 's' : ''} — review the changes below
          </p>
        </div>
      </motion.div>

      {/* Savings Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <MetricCard label="Distance Saved" value={`${totalSavings.distance.toFixed(1)} km`} icon={NavigationIcon} color="teal" delay={0.15} />
        <MetricCard label="Time Saved" value={`${totalSavings.time} mins`} icon={ClockIcon} color="blue" delay={0.2} />
        <MetricCard label="Fuel Saved" value={`₱${totalSavings.fuel.toLocaleString()}`} icon={FuelIcon} color="amber" delay={0.25} />
        <MetricCard label="CO₂ Reduced" value={`${totalSavings.co2.toFixed(1)} kg`} icon={LeafIcon} color="emerald" delay={0.3} />
      </div>

      {/* Route Selector (for batch mode) */}
      {mode === 'all' && results.length > 1 && <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
          {results.map((r, i) => <button key={r.routeId} onClick={() => onSelectResult(i)} className={`flex-shrink-0 px-3 py-2 text-xs font-medium rounded-lg transition-all ${selectedResultIndex === i ? 'bg-teal-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              <span className="font-mono">{r.routeId}</span>
              <span className="ml-1.5 text-[10px] opacity-75">
                {r.driverName.split(' ')[0]}
              </span>
            </button>)}
        </div>}

      {/* Before / After Comparison */}
      {activeResult && <motion.div key={activeResult.routeId} initial={{
      opacity: 0,
      y: 8
    }} animate={{
      opacity: 1,
      y: 0
    }} transition={{
      duration: 0.3
    }}>
          <div className="flex items-center gap-2 mb-4">
            <TruckIcon className="h-4 w-4 text-slate-500" />
            <h4 className="text-sm font-semibold text-slate-900">
              Route Comparison —{' '}
              <span className="font-mono text-teal-600">
                {activeResult.routeId}
              </span>
            </h4>
            <span className="text-xs text-slate-500 ml-auto">
              Driver: {activeResult.driverName}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            {/* Original Route */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Original Route
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    {activeResult.originalDistance} km
                  </span>
                  <span className="text-[10px] text-slate-400">•</span>
                  <span className="text-xs text-slate-500">
                    {activeResult.originalTime} min
                  </span>
                </div>
              </div>
              <WaypointTimeline waypoints={activeResult.originalWaypoints} variant="original" />
            </div>

            {/* Optimized Route */}
            <div className="bg-gradient-to-br from-teal-50/80 to-emerald-50/50 rounded-xl border border-teal-200 p-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-teal-600 uppercase tracking-wider flex items-center gap-1.5">
                  <ZapIcon className="h-3 w-3" />
                  Optimized Route
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-teal-700">
                    {activeResult.optimizedDistance} km
                  </span>
                  <span className="text-[10px] text-teal-400">•</span>
                  <span className="text-xs font-semibold text-teal-700">
                    {activeResult.optimizedTime} min
                  </span>
                </div>
              </div>
              <WaypointTimeline waypoints={activeResult.optimizedWaypoints} variant="optimized" />
            </div>
          </div>

          {/* Route-specific savings */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-4 sm:gap-6">
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-medium">
                Distance Reduction
              </p>
              <p className="text-sm font-bold text-teal-700">
                -
                {(activeResult.originalDistance - activeResult.optimizedDistance).toFixed(1)}{' '}
                km
                <span className="text-xs font-normal text-teal-500 ml-1">
                  (
                  {Math.round((activeResult.originalDistance - activeResult.optimizedDistance) / activeResult.originalDistance * 100)}
                  %)
                </span>
              </p>
            </div>
            <div className="h-8 w-px bg-slate-200 hidden sm:block" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-medium">
                Time Reduction
              </p>
              <p className="text-sm font-bold text-blue-700">
                -{activeResult.originalTime - activeResult.optimizedTime} min
                <span className="text-xs font-normal text-blue-500 ml-1">
                  (
                  {Math.round((activeResult.originalTime - activeResult.optimizedTime) / activeResult.originalTime * 100)}
                  %)
                </span>
              </p>
            </div>
            <div className="h-8 w-px bg-slate-200 hidden sm:block" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-medium">
                Fuel Savings
              </p>
              <p className="text-sm font-bold text-amber-700">
                ₱{activeResult.fuelSaved}
              </p>
            </div>
            <div className="h-8 w-px bg-slate-200 hidden sm:block" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-medium">
                CO₂ Reduced
              </p>
              <p className="text-sm font-bold text-emerald-700">
                {activeResult.co2Reduced} kg
              </p>
            </div>
          </div>
        </motion.div>}
    </motion.div>;
}
/* ─── Waypoint Timeline ─── */
function WaypointTimeline({
  waypoints,
  variant



}: {waypoints: RouteWaypoint[];variant: 'original' | 'optimized';}) {
  const isOptimized = variant === 'optimized';
  return <div className="space-y-0">
      {waypoints.map((wp, i) => {
      const isFirst = i === 0;
      const isLast = i === waypoints.length - 1;
      return <motion.div key={`${wp.id}-${i}`} initial={{
        opacity: 0,
        x: isOptimized ? 8 : -8
      }} animate={{
        opacity: 1,
        x: 0
      }} transition={{
        delay: 0.35 + i * 0.08
      }} className="flex items-start gap-3">
            {/* Timeline dots & line */}
            <div className="flex flex-col items-center flex-shrink-0 w-5">
              <div className={`h-3.5 w-3.5 rounded-full border-2 z-10 ${isFirst ? isOptimized ? 'bg-teal-500 border-teal-300' : 'bg-slate-500 border-slate-300' : isLast ? isOptimized ? 'bg-emerald-500 border-emerald-300' : 'bg-red-500 border-red-300' : isOptimized ? 'bg-teal-400 border-teal-200' : 'bg-slate-400 border-slate-200'}`} />
              {!isLast && <div className={`w-0.5 h-8 ${isOptimized ? 'bg-teal-200' : 'bg-slate-200'}`} />}
            </div>
            {/* Content */}
            <div className={`pb-3 ${isLast ? 'pb-0' : ''} min-w-0`}>
              <p className={`text-xs font-semibold truncate ${isOptimized ? 'text-teal-800' : 'text-slate-800'}`}>
                {wp.name}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-slate-500 truncate">
                  {wp.address}
                </span>
                <span className={`text-[10px] font-mono font-medium flex-shrink-0 ${isOptimized ? 'text-teal-600' : 'text-slate-500'}`}>
                  {wp.estimatedTime}
                </span>
              </div>
            </div>
          </motion.div>;
    })}
    </div>;
}
/* ─── Metric Card ─── */
function MetricCard({
  label,
  value,
  icon: Icon,
  color,
  delay






}: {label: string;value: string;icon: typeof ClockIcon;color: 'teal' | 'blue' | 'amber' | 'emerald';delay: number;}) {
  const colorMap = {
    teal: {
      bg: 'bg-teal-50',
      border: 'border-teal-100',
      icon: 'bg-teal-500',
      text: 'text-teal-800',
      label: 'text-teal-600'
    },
    blue: {
      bg: 'bg-blue-50',
      border: 'border-blue-100',
      icon: 'bg-blue-500',
      text: 'text-blue-800',
      label: 'text-blue-600'
    },
    amber: {
      bg: 'bg-amber-50',
      border: 'border-amber-100',
      icon: 'bg-amber-500',
      text: 'text-amber-800',
      label: 'text-amber-600'
    },
    emerald: {
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
      icon: 'bg-emerald-500',
      text: 'text-emerald-800',
      label: 'text-emerald-600'
    }
  };
  const c = colorMap[color];
  return <motion.div initial={{
    opacity: 0,
    y: 10
  }} animate={{
    opacity: 1,
    y: 0
  }} transition={{
    delay
  }} className={`${c.bg} ${c.border} border rounded-xl p-3.5`}>
      <div className="flex items-center gap-2 mb-2">
        <div className={`h-7 w-7 rounded-lg ${c.icon} flex items-center justify-center`}>
          <Icon className="h-3.5 w-3.5 text-white" />
        </div>
      </div>
      <p className={`text-lg font-bold ${c.text}`}>{value}</p>
      <p className={`text-[10px] font-medium ${c.label} mt-0.5`}>{label}</p>
    </motion.div>;
}