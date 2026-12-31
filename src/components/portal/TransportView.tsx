import { useState, type FormEvent } from 'react';
import { Bus, Plus, Trash2 } from 'lucide-react';
import type { TransportRoute, UserRole } from '../../data/schoolStore';
import { StatusText } from './StatusText';

interface TransportViewProps {
  role: UserRole;
  routes: TransportRoute[];
  onAddRoute: (route: Omit<TransportRoute, 'id'>) => Promise<void>;
  onUpdateStatus: (route: TransportRoute, nextStatus: TransportRoute['status']) => Promise<void>;
  onDeleteRoute: (id: string) => Promise<void>;
}

export function TransportView({
  role,
  routes,
  onAddRoute,
  onUpdateStatus,
  onDeleteRoute,
}: TransportViewProps) {
  const isAdmin = role === 'admin';
  const [showForm, setShowForm] = useState(false);
  const [routeCode, setRouteCode] = useState('');
  const [routeName, setRouteName] = useState('');
  const [driverName, setDriverName] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [currentStop, setCurrentStop] = useState('');
  const [nextStop, setNextStop] = useState('');
  const [etaMinutes, setEtaMinutes] = useState('12');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!routeCode.trim() || !routeName.trim()) return;
    await onAddRoute({
      routeCode: routeCode.trim(),
      routeName: routeName.trim(),
      driverName: driverName.trim() || 'Assigned Driver',
      vehicleNo: vehicleNo.trim() || 'MH-12-SB-1001',
      currentStop: currentStop.trim() || 'Campus Gate',
      nextStop: nextStop.trim() || 'Main Square',
      etaMinutes: Math.max(0, Number(etaMinutes) || 0),
      status: 'On Time',
    });
    setRouteCode('');
    setRouteName('');
    setDriverName('');
    setVehicleNo('');
    setCurrentStop('');
    setNextStop('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            School Bus & Transport Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track live stops, estimated arrival times, and route status across all school buses.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 whitespace-nowrap cursor-pointer self-start"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showForm ? 'Cancel' : 'Add Route'}
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={routeCode}
              onChange={(e) => setRouteCode(e.target.value)}
              placeholder="Route code (e.g. R-04)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              required
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              placeholder="Route name"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
              placeholder="Driver name"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={vehicleNo}
              onChange={(e) => setVehicleNo(e.target.value)}
              placeholder="Vehicle number"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono-tabular focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={currentStop}
              onChange={(e) => setCurrentStop(e.target.value)}
              placeholder="Current stop"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={nextStop}
              onChange={(e) => setNextStop(e.target.value)}
              placeholder="Next stop"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="number"
              min={0}
              max={180}
              value={etaMinutes}
              onChange={(e) => setEtaMinutes(e.target.value)}
              placeholder="ETA (minutes)"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono-tabular focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Save Route
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {routes.length === 0 ? (
          <div className="md:col-span-2 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No bus routes configured yet.
          </div>
        ) : (
          routes.map((route) => (
            <div
              key={route.id}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                    <Bus className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-mono-tabular text-xs font-semibold text-sky-700">
                      {route.routeCode} · {route.vehicleNo}
                    </p>
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      {route.routeName}
                    </h2>
                  </div>
                </div>

                <StatusText status={route.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                <div>
                  <p className="text-slate-500">Current Stop</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{route.currentStop}</p>
                </div>
                <div>
                  <p className="text-slate-500">Next Stop</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{route.nextStop}</p>
                </div>
                <div>
                  <p className="text-slate-500">Driver</p>
                  <p className="mt-0.5 font-medium text-slate-800">{route.driverName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Estimated Arrival</p>
                  <p className="mt-0.5 font-mono-tabular font-semibold text-slate-900">
                    {route.status === 'Completed' ? 'Arrived' : `${route.etaMinutes} min`}
                  </p>
                </div>
              </div>

              {isAdmin && (
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                    {(['On Time', 'Delayed', 'Completed'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => void onUpdateStatus(route, st)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          route.status === st
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteRoute(route.id)}
                    aria-label={`Delete ${route.routeName}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
