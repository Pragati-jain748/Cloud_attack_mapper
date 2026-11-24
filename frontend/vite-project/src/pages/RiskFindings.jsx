import React, { useState, useEffect } from 'react';
import { Search, ChevronRight, RefreshCw, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://127.0.0.1:8000';

const RiskFindings = () => {
  const navigate = useNavigate();
  const userId = Number(localStorage.getItem('user_id') || 1);
  const [searchTerm, setSearchTerm] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [findings, setFindings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchFindings();
  }, []);

  const fetchFindings = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/findings/?user_id=${userId}`);
      if (res.ok) {
        const data = await res.json();
        const list = data.unified_findings || [];
        // Map backend sources to display names
        const normalized = list.map(item => ({
          id: item.id || 'RF-000',
          severity: item.severity || 'Medium',
          source: item.source === 'gnn' ? 'GNN Path' : 
                  item.source === 'isolation_forest' ? 'Isolation Forest' : 
                  item.category === 'Human Misconfiguration' ? 'Misconfiguration' :
                  item.source === 'rule' ? 'Rule' : (item.source || 'GNN Path'),
          category: item.category || (item.source === 'rule' ? 'Human Misconfiguration' : 'AI Analysis'),
          rawSource: item.source,
          title: item.title || 'Security Finding',
          resource: item.resource || item.target_resource || 'AWS Resource',
          pathLength: item.pathLength || (item.hop_count ? `${item.hop_count} hops` : 'Direct')
        }));
        setFindings(normalized);
      }
    } catch (err) {
      console.warn("Could not fetch findings:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case 'Critical':
      case 'High':
        return <span className="px-2.5 py-0.5 text-xs font-bold uppercase rounded bg-red-500/20 text-red-300 border border-red-500/30">High</span>;
      case 'Medium':
        return <span className="px-2.5 py-0.5 text-xs font-bold uppercase rounded bg-[#d9541e]/20 text-[#d9541e] border border-[#d9541e]/30">Medium</span>;
      case 'Low':
        return <span className="px-2.5 py-0.5 text-xs font-bold uppercase rounded bg-white/15 text-[#f3eee3] border border-white/20">Low</span>;
      default:
        return <span className="px-2.5 py-0.5 text-xs font-bold uppercase rounded bg-white/10 text-gray-300">{severity}</span>;
    }
  };

  const getSourceBadge = (source) => {
    switch (source) {
      case 'Misconfiguration':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#d9541e]/20 text-[#d9541e] border border-[#d9541e]/30">
            Misconfiguration
          </span>
        );
      case 'Rule':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-teal-500/20 text-teal-300 border border-teal-500/30">
            Rule
          </span>
        );
      case 'Isolation Forest':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
            Isolation Forest
          </span>
        );
      case 'GNN Path':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-white/20 text-[#f3eee3] border border-white/30">
            GNN Path
          </span>
        );
      default:
        return <span className="text-xs text-gray-400">{source}</span>;
    }
  };

  const filteredFindings = findings.filter(f => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = f.title.toLowerCase().includes(term) || 
                          f.id.toLowerCase().includes(term) ||
                          f.resource.toLowerCase().includes(term);
    const matchesSource = sourceFilter === 'ALL' || f.source === sourceFilter;
    return matchesSearch && matchesSource;
  });

  return (
    <div className="space-y-6 max-w-[1500px] text-white font-sans">
      
      {/* Header */}
      <div className="pb-3 border-b border-white/10 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#f3eee3]">Risk Findings</h1>
          <p className="text-xs text-gray-300 mt-0.5">
            All prioritized security findings tagged by detection source.
          </p>
        </div>
        <button
          onClick={fetchFindings}
          className="text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
        <div className="flex items-center gap-2 overflow-x-auto">
          {['ALL', 'Misconfiguration', 'GNN Path', 'Isolation Forest', 'Rule'].map((src) => {
            const count = src === 'ALL' ? findings.length : findings.filter(f => f.source === src).length;
            const isSelected = sourceFilter === src;
            return (
              <button
                key={src}
                onClick={() => setSourceFilter(src)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#d9541e] to-[#f3eee3] text-black font-bold shadow-md'
                    : 'bg-[#111111]/70 text-gray-300 hover:text-white border border-white/15 hover:bg-white/10'
                }`}
              >
                {src === 'ALL' ? `All Findings (${count})` : `${src} (${count})`}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[260px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
          <input 
            type="text" 
            placeholder="Search by ID, title, or resource..." 
            className="w-full border border-white/15 bg-[#111111]/80 p-2 pl-9 rounded-xl text-xs text-[#f3eee3] placeholder-gray-400 focus:outline-none focus:border-[#d9541e] transition-colors shadow-xs"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Findings Table */}
      <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/5 border-b border-white/10 text-xs font-semibold uppercase tracking-wider text-gray-300 font-mono">
              <th className="p-4 w-24">ID</th>
              <th className="p-4 w-28">Severity</th>
              <th className="p-4 w-36">Source</th>
              <th className="p-4">Finding Title</th>
              <th className="p-4">Resource</th>
              <th className="p-4 text-center w-28">Path Length</th>
              <th className="p-4 text-right w-20">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-xs">
            {filteredFindings.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-8 text-center text-gray-400">
                  {isLoading ? 'Loading findings from backend...' : 'No findings match the current filter.'}
                </td>
              </tr>
            ) : (
              filteredFindings.map((finding) => (
                <tr key={finding.id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-mono text-gray-300 font-semibold">{finding.id}</td>
                  <td className="p-4">{getSeverityBadge(finding.severity)}</td>
                  <td className="p-4">{getSourceBadge(finding.source)}</td>
                  <td className="p-4 font-medium text-white">{finding.title}</td>
                  <td className="p-4 font-mono text-gray-300 truncate max-w-[200px]" title={finding.resource}>
                    {finding.resource}
                  </td>
                  <td className="p-4 text-center text-gray-300 font-medium">{finding.pathLength}</td>
                  <td className="p-4 text-right">
                    <button 
                      onClick={() => navigate(`/dashboard/findings/${finding.id}`)}
                      className="border border-white/15 hover:border-white/30 bg-white/10 hover:bg-white/20 text-white px-3 py-1 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer shadow-xs"
                    >
                      View <ChevronRight size={12} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
};

export default RiskFindings;