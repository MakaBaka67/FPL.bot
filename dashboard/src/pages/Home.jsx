import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { api } from '../lib/api';
import { useNavigate } from 'react-router-dom';
import { Activity, Users, Calendar, TrendingUp } from 'lucide-react';

export function HomePage() {
  const [totalPlayers, setTotalPlayers] = useState(null);
  const [upcomingGWs, setUpcomingGWs] = useState(null);
  const [priceChanges, setPriceChanges] = useState(null);
  const [systemHealth, setSystemHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      try {
        // Fetch player count from bootstrap
        const bootstrap = await api.bootstrap();
        const players = bootstrap.elements || [];
        if (!cancelled) setTotalPlayers(players.length);

        // Count all unfinished gameweeks
        const events = bootstrap.events || [];
        const upcoming = events.filter((gw) => !gw.finished);
        if (!cancelled) setUpcomingGWs(upcoming.length);

        // Price changes from Worker endpoint
        try {
          const changesResp = await fetch(`${api.workerUrl}/api/price-changes`);
          if (changesResp.ok) {
            const changes = await changesResp.json();
            if (!cancelled) setPriceChanges(changes.changes?.length ?? 0);
          } else {
            if (!cancelled) setPriceChanges('—');
          }
        } catch {
          if (!cancelled) setPriceChanges('—');
        }

        // System health check
        const health = await api.health();
        if (!cancelled) setSystemHealth(health.status || 'unknown');
      } catch (err) {
        if (!cancelled) setError('Failed to load dashboard data. Is the Worker API running?');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="space-y-6">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-6">
          <h2 className="text-lg font-bold text-amber-900">Dashboard unavailable</h2>
          <p className="text-amber-800">{error}</p>
          <p className="text-sm text-amber-700 mt-2">
            The Worker API may be down. Try again later or run locally:
            <br />
            <code className="font-mono text-sm">fplbot agent plan --gameweek 17 --confirm</code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">FPL.bot Dashboard</h1>
        <p className="text-slate-600 mt-2">
          Fantasy Premier League squad optimization, powered by CBC solver and ML predictions.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <p className="text-slate-500">Loading dashboard data…</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {totalPlayers !== null && (
            <Card key="total-players" className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Players</p>
                  <p className="text-2xl font-bold text-slate-900">{totalPlayers}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                  <Users size={20} />
                </div>
              </div>
            </Card>
          )}
          {upcomingGWs !== null && (
            <Card key="upcoming-gws" className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Upcoming GWs</p>
                  <p className="text-2xl font-bold text-slate-900">{upcomingGWs}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600">
                  <Calendar size={20} />
                </div>
              </div>
            </Card>
          )}
          {priceChanges !== null && (
            <Card key="price-changes" className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Price Changes</p>
                  <p className="text-2xl font-bold text-slate-900">{priceChanges}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600">
                  <TrendingUp size={20} />
                </div>
              </div>
            </Card>
          )}
          {systemHealth !== null && (
            <Card key="system-health" className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">System Health</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {systemHealth}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600">
                  <Activity size={20} />
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Users size={20} className="text-blue-600" />
            Quick Actions
          </h3>
          <div className="space-y-3">
            <button
              className="btn-primary w-full"
              onClick={() => navigate('/squad')}
            >
              Optimize My Squad
            </button>
            <button
              className="btn-secondary w-full"
              onClick={() => navigate('/players')}
            >
              Browse Players
            </button>
            <button
              className="btn-secondary w-full"
              onClick={() => navigate('/gameweeks')}
            >
              View Gameweeks
            </button>
            <button
              className="btn-secondary w-full"
              onClick={() => navigate('/ml')}
            >
              ML Predictions
            </button>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Activity size={20} className="text-blue-600" />
            System Status
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Worker API</span>
              <span className="text-xs font-medium">
                {systemHealth === 'ok' ? ('Online') : ('Offline')}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">CBC Solver</span>
              <span className="text-xs font-medium text-slate-500">Available (agent-side)</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">ML Models</span>
              <span className="text-xs font-medium text-slate-500">Available (agent-side)</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
