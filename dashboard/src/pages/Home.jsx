import React, { useState, useEffect } from 'react';
import { Card, Skeleton } from '../components/Card';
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
        const bootstrap = await api.bootstrap();
        const players = bootstrap.elements || [];
        if (!cancelled) setTotalPlayers(players.length);

        const events = bootstrap.events || [];
        const upcoming = events.filter((gw) => !gw.finished);
        if (!cancelled) setUpcomingGWs(upcoming.length);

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
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
          <h2 className="text-lg font-bold text-amber-900">Dashboard unavailable</h2>
          <p className="text-amber-800 mt-2">{error}</p>
          <p className="text-sm text-amber-700 mt-2">
            The Worker API may be down. Try again later or run locally:
            <br />
            <code className="font-mono text-sm">fplbot agent plan --gameweek 17 --confirm</code>
          </p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      key: 'total-players',
      label: 'Total Players',
      value: totalPlayers,
      icon: Users,
      color: 'bg-blue-100 text-blue-600',
      loaded: totalPlayers !== null,
    },
    {
      key: 'upcoming-gws',
      label: 'Upcoming GWs',
      value: upcomingGWs,
      icon: Calendar,
      color: 'bg-green-100 text-green-600',
      loaded: upcomingGWs !== null,
    },
    {
      key: 'price-changes',
      label: 'Price Changes',
      value: priceChanges,
      icon: TrendingUp,
      color: 'bg-purple-100 text-purple-600',
      loaded: priceChanges !== null,
    },
    {
      key: 'system-health',
      label: 'System Health',
      value: systemHealth,
      icon: Activity,
      color: 'bg-orange-100 text-orange-600',
      loaded: systemHealth !== null,
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-display font-bold text-ink">FPL.bot Dashboard</h1>
        <p className="text-muted mt-2">
          Fantasy Premier League squad optimization, powered by CBC solver and ML predictions.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((s) => (
            <Card key={s.key} className="border-transparent">
              <Skeleton className="h-16 w-24 mb-4" />
              <Skeleton className="h-8 w-32" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((s) => (
            <Card key={s.key} className="border-transparent">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted">{s.label}</p>
                  <p className="text-2xl font-bold text-ink">{s.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                  <s.icon size={20} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <h3 className="text-lg font-display font-bold text-ink mb-4 flex items-center gap-2">
            <Users size={20} className="text-accent" />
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

        <Card>
          <h3 className="text-lg font-display font-bold text-ink mb-4 flex items-center gap-2">
            <Activity size={20} className="text-accent" />
            System Status
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
              <span className="text-sm text-muted">Worker API</span>
              <span className="text-xs font-medium">
                {systemHealth === 'ok' ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
              <span className="text-sm text-muted">CBC Solver</span>
              <span className="text-xs font-medium text-muted">Available (agent-side)</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
              <span className="text-sm text-muted">ML Models</span>
              <span className="text-xs font-medium text-muted">Available (agent-side)</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
