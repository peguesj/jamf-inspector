import React, { useEffect, useState, useCallback } from 'react';
import { loadConfig, OrchestrationSummary } from '../config';
import { Dialog } from '@headlessui/react';
import { FiRefreshCw, FiX, FiSearch, FiPlusCircle } from 'react-icons/fi';
import { orchestrateJamfApi } from '../services/orchestrate';

interface TokenSummary { baseUrl: string; expiresEpoch: number; username: string }

export const DiscoveryPanel: React.FC = () => {
  // Orchestration modal state (moved inside component to comply with Hooks rules)
  const [showOrchestrate, setShowOrchestrate] = useState(false);
  const [orchestrateForm, setOrchestrateForm] = useState({ baseUrl: '', username: '', password: '' });
  const [orchestrateLoading, setOrchestrateLoading] = useState(false);
  const [orchestrateError, setOrchestrateError] = useState<string | null>(null);
  const [orchestrations, setOrchestrations] = useState<OrchestrationSummary[]>([]);
  const [tokens, setTokens] = useState<TokenSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBaseUrl, setSelectedBaseUrl] = useState<string | null>(null);
  const [endpointData, setEndpointData] = useState<any[]>([]);
  const [endpointLoading, setEndpointLoading] = useState(false);
  const [endpointError, setEndpointError] = useState<string | null>(null);
  const [endpointLimit, setEndpointLimit] = useState(100);
  const [endpointOffset, setEndpointOffset] = useState(0);
  const [endpointQuery, setEndpointQuery] = useState('');
  const [endpointMethod, setEndpointMethod] = useState('');
  const [endpointMeta, setEndpointMeta] = useState<{ filteredTotal?: number; returned?: number; } | null>(null);
  const [now, setNow] = useState<number>(Math.floor(Date.now()/1000));

  // Update time every second for countdowns
  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now()/1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const applyData = useCallback((data: { orchestrations?: OrchestrationSummary[]; tokens?: TokenSummary[] }) => {
    setOrchestrations(data.orchestrations || []);
    setTokens(data.tokens || []);
  }, []);

  const fetchConfigData = useCallback(async () => {
    setRefreshing(true);
    try {
      const { orchestrations = [], tokens = [] } = await loadConfig();
      applyData({ orchestrations, tokens });
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRefreshing(false);
    }
  }, [applyData]);

  useEffect(() => {
    (async () => {
      try {
        const { orchestrations = [], tokens = [] } = await loadConfig();
        applyData({ orchestrations, tokens });
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [applyData]);

  const fetchEndpoints = async (baseUrl: string, opts?: { reset?: boolean }) => {
    setEndpointLoading(true);
    setEndpointError(null);
    if (opts?.reset) setEndpointOffset(0);
    try {
      const encoded = encodeURIComponent(baseUrl);
      const params = new URLSearchParams();
      params.set('limit', String(endpointLimit));
      params.set('offset', String(endpointOffset));
      if (endpointQuery) params.set('q', endpointQuery);
      if (endpointMethod) params.set('method', endpointMethod);
      const res = await fetch(`/api/discovery/${encoded}/endpoints?${params.toString()}`);
      if (!res.ok) throw new Error(`Failed to load endpoints (${res.status})`);
      const json = await res.json();
      setEndpointData(json.endpoints || []);
      setEndpointMeta({ filteredTotal: json.filteredTotal, returned: json.returned });
    } catch (err) {
      setEndpointError((err as Error).message);
    } finally {
      setEndpointLoading(false);
    }
  };

  const openEndpoints = async (baseUrl: string) => {
    setSelectedBaseUrl(baseUrl);
    setEndpointData([]);
    setEndpointOffset(0);
    await fetchEndpoints(baseUrl, { reset: true });
  };

  const closeModal = () => {
    setSelectedBaseUrl(null);
    setEndpointData([]);
    setEndpointError(null);
    setEndpointQuery('');
    setEndpointMethod('');
    setEndpointMeta(null);
  };

  const formatCountdown = (expiresEpoch: number) => {
    const diff = expiresEpoch - now;
    if (diff <= 0) return 'expired';
    const m = Math.floor(diff / 60);
    const s = diff % 60;
    return `${m}m ${s}s`;
  };

  const handleOrchestrate = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrchestrateLoading(true);
    setOrchestrateError(null);
    try {
      await orchestrateJamfApi(orchestrateForm);
      await fetchConfigData();
      setShowOrchestrate(false);
      setOrchestrateForm({ baseUrl: '', username: '', password: '' });
    } catch (err) {
      setOrchestrateError((err as Error).message);
    } finally {
      setOrchestrateLoading(false);
    }
  };

  if (loading) return <div className="p-4 text-sm text-gray-500" aria-live="polite">Loading discovery data...</div>;
  if (error) return <div className="p-4 text-sm text-red-600" aria-live="assertive">Failed to load discovery data: {error}</div>;

  return (
    <div className="space-y-6" aria-live="polite">
      <section>
        <div className="flex items-center justify-between mb-2 gap-3 flex-wrap">
          <h3 className="text-lg font-semibold">Discovered Jamf API Configurations</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchConfigData}
              disabled={refreshing}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded text-sm font-medium border ${refreshing ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-50'} bg-white`}
              aria-busy={refreshing}
            >
              <FiRefreshCw className={refreshing ? 'animate-spin' : ''} /> {refreshing ? 'Refreshing' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={() => setShowOrchestrate(true)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded text-sm font-medium border bg-white hover:bg-gray-50"
            >
              <FiPlusCircle /> Discover New
            </button>
          </div>
        </div>
      <Dialog open={showOrchestrate} onClose={() => setShowOrchestrate(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
        <div className="fixed inset-0 flex items-start justify-center p-4 overflow-y-auto">
          <Dialog.Panel className="w-full max-w-md bg-white rounded shadow-lg border border-gray-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-semibold">Discover New Jamf API</Dialog.Title>
              <button onClick={() => setShowOrchestrate(false)} className="p-1 rounded hover:bg-gray-100" aria-label="Close"><FiX /></button>
            </div>
            <form className="space-y-3" onSubmit={handleOrchestrate}>
              <input type="text" className="w-full rounded border px-2 py-1" placeholder="Base URL (e.g. https://jamf.example.com)" value={orchestrateForm.baseUrl} onChange={e => setOrchestrateForm(f => ({ ...f, baseUrl: e.target.value }))} required />
              <input type="text" className="w-full rounded border px-2 py-1" placeholder="Username" value={orchestrateForm.username} onChange={e => setOrchestrateForm(f => ({ ...f, username: e.target.value }))} required />
              <input type="password" className="w-full rounded border px-2 py-1" placeholder="Password" value={orchestrateForm.password} onChange={e => setOrchestrateForm(f => ({ ...f, password: e.target.value }))} required />
              <button type="submit" className="w-full py-2 px-4 bg-blue-600 text-white rounded flex items-center justify-center gap-2" disabled={orchestrateLoading}>{orchestrateLoading ? 'Discovering…' : 'Discover'}</button>
              {orchestrateError && <div className="text-red-600 text-xs mt-2">{orchestrateError}</div>}
            </form>
          </Dialog.Panel>
        </div>
      </Dialog>
        {orchestrations.length === 0 ? (
          <div className="text-sm text-gray-500">No orchestrations recorded yet.</div>
        ) : (
          <div className="divide-y rounded border border-gray-200">
            {orchestrations.map(o => (
              <div key={o.baseUrl} className="p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-sm font-medium">{o.baseUrl}</div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">{o.endpoints} endpoints</span>
                    <button
                      type="button"
                      onClick={() => openEndpoints(o.baseUrl)}
                      className="text-xs px-2 py-0.5 rounded border bg-white hover:bg-gray-50 flex items-center gap-1"
                      aria-label={`View endpoints for ${o.baseUrl}`}
                    >
                      <FiSearch /> Details
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-gray-600">
                  {o.discoveredAt && <span>Discovered: {new Date(o.discoveredAt).toLocaleString()}</span>}
                  <span>Schemas: {o.hasSchemas ? 'Yes' : 'No'}</span>
                  {o.tokenInfo && (
                    <span>Token: {o.tokenInfo.username} (expires {formatCountdown(o.tokenInfo.expiresEpoch)})</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <section>
        <h3 className="text-lg font-semibold mb-2">Token Cache</h3>
        {tokens.length === 0 ? (
          <div className="text-sm text-gray-500">No cached tokens</div>
        ) : (
          <table className="w-full text-sm border rounded border-gray-200">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-3 py-2 font-medium">Base URL</th>
                <th className="px-3 py-2 font-medium">Username</th>
                <th className="px-3 py-2 font-medium">Expires (local)</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map(t => {
                const diff = t.expiresEpoch - now;
                const danger = diff < 60;
                return (
                  <tr key={t.baseUrl} className={`border-t ${danger ? 'bg-red-50' : ''}`}>
                    <td className="px-3 py-2 font-mono text-xs">{t.baseUrl}</td>
                    <td className="px-3 py-2">{t.username}</td>
                    <td className="px-3 py-2" aria-label={`Expires in ${diff}s`}>{formatCountdown(t.expiresEpoch)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <Dialog open={!!selectedBaseUrl} onClose={closeModal} className="relative z-50">
        <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
        <div className="fixed inset-0 flex items-start justify-center p-4 overflow-y-auto">
          <Dialog.Panel className="w-full max-w-3xl bg-white rounded shadow-lg border border-gray-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-semibold">Endpoints: {selectedBaseUrl}</Dialog.Title>
              <button onClick={closeModal} className="p-1 rounded hover:bg-gray-100" aria-label="Close endpoint details"><FiX /></button>
            </div>
            {endpointLoading && <div className="text-sm text-gray-500">Loading endpoints...</div>}
            {endpointError && <div className="text-sm text-red-600">{endpointError}</div>}
            {!endpointLoading && !endpointError && (
              endpointData.length === 0 ? (
                <div className="text-sm text-gray-500">No endpoints parsed.</div>
              ) : (
                <div className="max-h-[70vh] overflow-hidden flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2 items-end">
                    <input type="text" placeholder="Search path/summary" value={endpointQuery} onChange={e => setEndpointQuery(e.target.value)} className="rounded border px-2 py-1 text-xs" />
                    <select value={endpointMethod} onChange={e => setEndpointMethod(e.target.value)} className="rounded border px-2 py-1 text-xs">
                      <option value="">Any Method</option>
                      {['GET','POST','PUT','DELETE','PATCH'].map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <select value={endpointLimit} onChange={e => { setEndpointLimit(Number(e.target.value)); setEndpointOffset(0); }} className="rounded border px-2 py-1 text-xs">
                      {[50,100,250,500].map(l => <option key={l} value={l}>{l} / page</option>)}
                    </select>
                    <button type="button" className="px-3 py-1 text-xs rounded border bg-white hover:bg-gray-50" onClick={() => { setEndpointOffset(0); fetchEndpoints(selectedBaseUrl!, { reset: true }); }}>Apply</button>
                    <div className="text-xs text-gray-500 ml-auto pr-1">{endpointMeta?.filteredTotal ?? 0} total (showing {endpointData.length})</div>
                  </div>
                  <div className="flex-1 overflow-auto border rounded">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-2 py-1 text-left font-medium">Method</th>
                        <th className="px-2 py-1 text-left font-medium">Path</th>
                        <th className="px-2 py-1 text-left font-medium">Summary</th>
                      </tr>
                    </thead>
                    <tbody>
                      {endpointData.map((e: any, idx: number) => (
                        <tr key={idx} className="border-t hover:bg-gray-50">
                          <td className="px-2 py-1 font-mono"><span className="px-1 py-0.5 rounded bg-gray-200 text-gray-800">{e.method}</span></td>
                          <td className="px-2 py-1 font-mono break-all">{e.path}</td>
                          <td className="px-2 py-1 truncate max-w-[260px]" title={e.summary || e.description}>{e.summary || e.description || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <button type="button" disabled={endpointOffset===0 || endpointLoading} onClick={() => { const newOffset = Math.max(endpointOffset - endpointLimit, 0); setEndpointOffset(newOffset); fetchEndpoints(selectedBaseUrl!); }} className="px-2 py-1 rounded border bg-white disabled:opacity-40">Prev</button>
                    <button type="button" disabled={endpointLoading || ((endpointMeta?.filteredTotal||0) <= endpointOffset + endpointLimit)} onClick={() => { const newOffset = endpointOffset + endpointLimit; setEndpointOffset(newOffset); fetchEndpoints(selectedBaseUrl!); }} className="px-2 py-1 rounded border bg-white disabled:opacity-40">Next</button>
                    <span className="ml-auto">Offset {endpointOffset}</span>
                  </div>
                </div>
              )
            )}
          </Dialog.Panel>
        </div>
      </Dialog>
    </div>
  );
};

export default DiscoveryPanel;
