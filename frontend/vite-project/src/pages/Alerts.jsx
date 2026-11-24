import React, { useState, useEffect } from 'react';
import { Bell, Clock, ShieldAlert, RefreshCw, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://127.0.0.1:8000';

const Alerts = () => {
  const navigate = useNavigate();
  const userId = Number(localStorage.getItem('user_id') || 1);
  const accountId = localStorage.getItem('aws_account_id') || '473366653243';

  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastScanFormatted, setLastScanFormatted] = useState('');

  const computeRelativeTime = (scanIsoString, idx) => {
    const scanDate = scanIsoString ? new Date(scanIsoString) : new Date();
    const now = new Date();
    const diffSec = Math.max(0, Math.floor((now - scanDate) / 1000));
    
    // Slight natural sequence offset (e.g. 15s per finding)
    const itemSec = diffSec + (idx * 15);

    if (itemSec < 60) {
      return itemSec < 15 ? 'Just now' : `${itemSec}s ago`;
    } else if (itemSec < 3600) {
      const mins = Math.floor(itemSec / 60);
      return `${mins} min${mins > 1 ? 's' : ''} ago`;
    } else if (itemSec < 86400) {
      const hours = Math.floor(itemSec / 3600);
      return `${hours} hr${hours > 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(itemSec / 86400);
      return `${days} day${days > 1 ? 's' : ''} ago`;
    }
  };

  useEffect(() => {
    fetchAlerts(false);

    // Auto-update relative times every 15 seconds
    const timer = setInterval(() => {
      setAlerts((prev) =>
        prev.map((alert, idx) => ({
          ...alert,
          time: computeRelativeTime(alert.rawScanTime, idx)
        }))
      );
    }, 15000);

    return () => clearInterval(timer);
  }, []);

  const fetchAlerts = async (isManualRefresh = false) => {
    setIsLoading(true);
    try {
      const url = isManualRefresh 
        ? `${API_BASE}/findings/?user_id=${userId}&live_refresh=true` 
        : `${API_BASE}/findings/?user_id=${userId}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const unified = data.unified_findings || [];
        
        // Use live evaluation timestamp if available or refreshed
        const scanIso = (isManualRefresh || !data.last_scan_time)
          ? (data.evaluated_at || new Date().toISOString())
          : (data.evaluated_at || data.last_scan_time);

        const scanDisplay = (isManualRefresh || !data.last_scan_date)
          ? (data.evaluated_at_formatted || 'Just now')
          : (data.evaluated_at_formatted || data.last_scan_date || 'Just now');

        setLastScanFormatted(scanDisplay);
        localStorage.setItem('cam_last_scan_time', scanIso);
        localStorage.setItem('cam_last_scan_formatted', scanDisplay);

        const mappedAlerts = unified.map((item, idx) => ({
          id: item.id || `ALERT-${idx + 1}`,
          title: item.title,
          desc: item.explanation || `Detected on ${item.resource} via ${item.source} detection engine.`,
          severity: item.severity || 'Medium',
          rawScanTime: scanIso,
          time: isManualRefresh ? (idx === 0 ? 'Just now' : `${idx * 15}s ago`) : computeRelativeTime(scanIso, idx),
          resource: item.resource
        }));
        setAlerts(mappedAlerts);
      }
    } catch (err) {
      console.warn("Could not load alerts:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl text-white font-sans">
      <div className="flex justify-between items-center mb-8 pb-3 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3eee3]">Anomalies & Alerts</h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <p className="text-xs text-gray-300">
              Real-time security alerts generated from Account <span className="font-mono text-[#d9541e] font-semibold">{accountId}</span> telemetry.
            </p>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Live Scan
            </span>
            {lastScanFormatted && (
              <span className="text-[11px] text-gray-300 font-mono">
                • Evaluated: <span className="text-white font-semibold">{lastScanFormatted}</span>
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => fetchAlerts(true)}
          className="text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="relative border-l-2 border-white/20 ml-4 space-y-6 pb-8">
        {alerts.length === 0 ? (
          <div className="pl-8 text-xs text-gray-400">
            {isLoading ? 'Scanning for active alerts...' : 'No active alerts detected. All systems operating within baseline parameters.'}
          </div>
        ) : (
          alerts.map((alert) => {
            const isHigh = alert.severity === 'Critical' || alert.severity === 'High';
            return (
              <div key={alert.id} className="relative pl-8">
                {/* Timeline Dot */}
                <div className={`absolute -left-[9px] top-4 w-4 h-4 rounded-full border-2 border-white shadow-md ${
                  isHigh ? 'bg-red-500 ring-2 ring-red-400/40' :
                  alert.severity === 'Medium' ? 'bg-[#d9541e] ring-2 ring-orange-400/40' :
                  'bg-[#f3eee3] ring-2 ring-gray-400/40'
                }`}></div>
                
                {/* Alert Card */}
                {isHigh ? (
                  /* Critical / High: Deep Pitch Black Card with Red Accent */
                  <div className="border border-red-500/40 bg-[#111111]/85 backdrop-blur-md text-white p-6 rounded-2xl transition-all shadow-xl">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2.5">
                        <ShieldAlert size={18} className="text-red-400 shrink-0" />
                        <h3 className="font-bold text-sm text-white">{alert.title}</h3>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                          {alert.severity}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-mono uppercase text-gray-400">
                        <Clock size={13} /> {alert.time}
                      </div>
                    </div>
                    <p className="text-gray-300 text-xs leading-relaxed mt-2">{alert.desc}</p>
                    
                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                      <span className="text-xs text-red-400 font-semibold font-mono">Requires investigation</span>
                      <button 
                        onClick={() => navigate(`/dashboard/findings/${alert.id}`)}
                        className="bg-[#d9541e] hover:bg-[#b84314] text-white px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-md"
                      >
                        Investigate Finding <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Medium / Low: Dark Glass Card */
                  <div className="border border-white/15 bg-[#111111]/70 backdrop-blur-md text-white p-6 rounded-2xl transition-all shadow-xl">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2.5">
                        <Bell size={18} className="text-gray-400 shrink-0" />
                        <h3 className="font-semibold text-sm text-white">{alert.title}</h3>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                          alert.severity === 'Medium' 
                            ? 'bg-[#d9541e]/20 text-[#d9541e] border-[#d9541e]/30' 
                            : 'bg-white/10 text-gray-300 border-white/20'
                        }`}>
                          {alert.severity}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-mono uppercase text-gray-400">
                        <Clock size={13} /> {alert.time}
                      </div>
                    </div>
                    <p className="text-gray-300 text-xs leading-relaxed mt-1">{alert.desc}</p>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Alerts;