import React, { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { api } from '../lib/api';
import { formatPrice, formatPoints, positionColor, positionShort } from '../lib/utils';
import { Search, Loader, ArrowUpDown } from 'lucide-react';

export function PlayersPage() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('ep_next');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  useEffect(() => {
    api.players()
      .then((data) => {
        setPlayers(Array.isArray(data) ? data : data.elements || []);
        setLoading(false);
      })
      .catch((err) => {
        setError('Failed to load players. Is the Worker API running?');
        setLoading(false);
      });
  }, []);

  const filtered = players
    .filter((p) => {
      const posMatch =
        filter === 'ALL' ||
        (p.position || positionShort(p.position)) ===
          { GK: 'GK', DEF: 'DEF', MID: 'MID', FWD: 'FWD' }[filter];
      const searchMatch =
        p.web_name?.toLowerCase().includes(search.toLowerCase()) ||
        p.team_name?.toLowerCase().includes(search.toLowerCase());
      return posMatch && searchMatch;
    })
    .sort((a, b) => {
      const aVal = a[sortBy] != null ? a[sortBy] : 0;
      const bVal = b[sortBy] != null ? b[sortBy] : 0;
      return bVal - aVal;
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-display font-bold text-ink">Player Explorer</h1>
          <p className="text-muted mt-1">
            Browse and filter FPL players by expected points, price, and position
          </p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search players or teams…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input-field pl-9"
          />
        </div>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <button
          onClick={() => { setFilter('ALL'); setPage(1); }}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            filter === 'ALL'
              ? 'bg-accent text-white'
              : 'bg-white text-slate-600 border border-border hover:bg-slate-light'
          }`}
        >
          All
        </button>
        {[
          ['GK', 'Goalkeeper'],
          ['DEF', 'Defender'],
          ['MID', 'Midfielder'],
          ['FWD', 'Forward'],
        ].map(([pos, label]) => (
          <button
            key={pos}
            onClick={() => { setFilter(pos); setPage(1); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              filter === pos
                ? 'bg-accent text-white'
                : 'bg-white text-slate-600 border border-border hover:bg-slate-light'
            }`}
          >
            {label}
          </button>
        ))}
        <button
          onClick={() => { setSortBy(sortBy === 'ep_next' ? 'form' : 'ep_next'); setPage(1); }}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-white text-slate-600 border border-border hover:bg-slate-light flex items-center gap-1"
        >
          Sort by {sortBy === 'ep_next' ? 'xP' : 'Form'}
          <ArrowUpDown size={14} className="ml-1" />
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader className="w-8 h-8 animate-spin text-accent" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-slate-light">
                <th className="px-4 py-3 text-sm font-semibold text-muted">Player</th>
                <th className="px-4 py-3 text-sm font-semibold text-muted">Pos</th>
                <th className="px-4 py-3 text-sm font-semibold text-muted">Team</th>
                <th className="px-4 py-3 text-sm font-semibold text-muted text-right">Price</th>
                <th className="px-4 py-3 text-sm font-semibold text-muted text-right">xP</th>
                <th className="px-4 py-3 text-sm font-semibold text-muted text-right">Form</th>
                <th className="px-4 py-3 text-sm font-semibold text-muted text-right">Own %</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-500">
                    No players found
                  </td>
                </tr>
              )}
              {filtered.length > 0 &&
                paginated.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-slate-100 hover:bg-slate-light transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">{p.web_name}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded ${positionColor(p.position)}`}
                      >
                        {positionShort(p.position)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.team_name}</td>
                    <td className="px-4 py-3 text-right font-medium text-ink">
                      {formatPrice(p.now_cost || p.price * 10)}
                    </td>
                    <td className="px-4 py-3 text-right text-blue-600 font-medium">
                      {formatPoints(p.ep_next || 0)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {formatPoints(p.form || 0)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {p.selected_by_percent?.toFixed(1) || '—'}%
                    </td>
                  </tr>
                ))}
              {filtered.length > 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-4 text-center text-slate-500 text-sm">
                    Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, filtered.length)} of{' '}
                    {filtered.length} players
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > PAGE_SIZE && (
        <div className="flex items-center justify-between pt-4">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-3 py-1.5 rounded-lg text-sm font-medium text-muted bg-white border border-border hover:bg-slate-light disabled:opacity-50 disabled:pointer-events-none"
          >
            Prev
          </button>
          <span className="text-xs text-muted">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page * PAGE_SIZE >= filtered.length}
            className="px-3 py-1.5 rounded-lg text-sm font-medium text-muted bg-white border border-border hover:bg-slate-light disabled:opacity-50 disabled:pointer-events-none"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
