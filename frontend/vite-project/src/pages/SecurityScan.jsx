import React, { useState, useEffect } from 'react';
import { Play, RotateCw, CheckCircle2, Clock, ShieldAlert, Cpu, Server } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

const SecurityScan = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Ready to scan AWS environment');
  const [lastScanResult, setLastScanResult] = useState(null);
  const [history, setHistory] = useState([]);

  const userId = Number(localStorage.getItem('user_id') || 1);
  const accountId = localStorage.getItem('aws_account_id') || '473366653243';

  useEffect(() => {
    fetchScanHistory();
  }, []);

  const fetchScanHistory = async () => {
    try {
      const res = await fetch(`${API_BASE}/scan/history?user_id=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (err) {
      console.warn("Could not fetch scan history:", err);
    }
  };

  const handleStartScan = async () => {
    setIsScanning(true);
    setProgress(10);
    setStatusMessage('Initiating AWS read-only STS assume role...');

    try {
      const roleArn = localStorage.getItem('aws_role_arn') || 'arn:aws:iam::473366653243:role/CloudAttackMapperReadRole';
      
      const p1 = setTimeout(() => {
        setProgress(35);
        setStatusMessage('Scanning IAM Roles, Inline Policies, and Permission Boundaries...');
      }, 700);

      const p2 = setTimeout(() => {
        setProgress(65);
        setStatusMessage('Inspecting EC2 Instances, Security Groups, and Ingress Rules...');
      }, 1500);

      const p3 = setTimeout(() => {
        setProgress(85);
        setStatusMessage('Constructing In-Memory Attack Graph & Running GNN Traversal...');
      }, 2300);

      const res = await fetch(`${API_BASE}/scan/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          role_arn: roleArn,
          user_id: userId
        })
      });

      clearTimeout(p1);
      clearTimeout(p2);
      clearTimeout(p3);

      if (res.ok) {
        const result = await res.json();
        setProgress(100);
        setStatusMessage('Cloud Security Scan complete! Graph mapped successfully.');
        setLastScanResult(result);
        
        // Save scan time
        const nowIso = new Date().toISOString();
        const nowFormatted = new Date().toLocaleDateString('en-US', { 
          month: 'short', day: 'numeric', year: 'numeric' 
        }) + ' • ' + new Date().toLocaleTimeString('en-US', { 
          hour: '2-digit', minute: '2-digit' 
        });
        localStorage.setItem('cam_last_scan_time', nowIso);
        localStorage.setItem('cam_last_scan_formatted', nowFormatted);
        
        fetchScanHistory();
      } else {
        setStatusMessage('Scan encountered an error while indexing AWS resources.');
      }
    } catch (err) {
      console.error(err);
      setStatusMessage('Network error connecting to scanner backend.');
    } finally {
      setTimeout(() => setIsScanning(false), 800);
    }
  };

  const formatScanDate = (item) => {
    if (item.formatted_date) return item.formatted_date;
    if (item.timestamp) {
      try {
        const d = new Date(item.timestamp);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + 
               ' • ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      } catch {
        return item.timestamp;
      }
    }
    return 'Recently';
  };

  return (
    <div className="space-y-6 max-w-5xl text-white font-sans">
      
      {/* Header */}
      <div className="pb-3 border-b border-white/10 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3eee3]">Security Scanner</h1>
          <p className="text-xs text-gray-200 mt-1">
            Real AWS API ingestion engine constructing attack paths and detecting configuration drift.
          </p>
        </div>
      </div>

      {/* Real Scan Notification */}
      {lastScanResult && (
        <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs flex items-center justify-between shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            <div>
              <span className="font-semibold block text-white">Scan Completed Successfully!</span>
              <span className="font-mono text-emerald-300">
                Discovered {lastScanResult.discovered_resources} cloud resources • {lastScanResult.attack_graph_nodes} graph nodes mapped • Mode: Live AWS STS
              </span>
            </div>
          </div>
          <span className="font-mono text-gray-400 text-[11px]">Scan #{lastScanResult.scan_id}</span>
        </div>
      )}

      {/* Main Scanner Control Card */}
      <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h2 className="text-base font-bold text-[#f3eee3] mb-1">Initiate Full Cloud Scan</h2>
            <p className="text-xs text-gray-300 max-w-lg leading-relaxed">
              Scans connected AWS environment (Account <span className="font-mono text-[#d9541e] font-semibold">{accountId}</span>) across IAM, EC2, S3, and Security Groups to construct lateral attack graphs.
            </p>
          </div>

          <button
            onClick={handleStartScan}
            disabled={isScanning}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-md ${
              isScanning 
                ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed border border-white/10' 
                : 'bg-gradient-to-r from-[#d9541e] to-[#f3eee3] hover:opacity-90 text-black active:scale-95'
            }`}
          >
            {isScanning ? (
              <>
                <RotateCw className="animate-spin" size={14} /> Scanning AWS...
              </>
            ) : (
              <>
                <Play size={14} /> Start New Scan
              </>
            )}
          </button>
        </div>

        {/* Progress Bar & Status */}
        {isScanning && (
          <div className="mt-6 pt-5 border-t border-white/10">
            <div className="flex justify-between text-xs mb-2">
              <span className="font-mono text-[#d9541e] flex items-center gap-1.5 font-semibold">
                <span className="w-2 h-2 rounded-full bg-[#d9541e] animate-pulse"></span>
                {statusMessage}
              </span>
              <span className="font-mono text-gray-300 font-bold">{progress}%</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-[#d9541e] via-[#111111] to-[#f3eee3] h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Scan Scope Pills */}
        <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2 text-gray-300">
            <CheckCircle2 size={13} className="text-[#d9541e]" /> IAM Roles & Policies
          </div>
          <div className="flex items-center gap-2 text-gray-300">
            <CheckCircle2 size={13} className="text-[#d9541e]" /> S3 Bucket ACLs & Policies
          </div>
          <div className="flex items-center gap-2 text-gray-300">
            <CheckCircle2 size={13} className="text-[#d9541e]" /> Security Groups & Ports
          </div>
          <div className="flex items-center gap-2 text-gray-300">
            <CheckCircle2 size={13} className="text-[#d9541e]" /> EC2 Public Exposures
          </div>
        </div>
      </div>

      {/* Scan History Table */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">Scan History</h3>
        
        <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl">
          <table className="w-full text-left">
            <thead className="bg-white/5 border-b border-white/10 text-xs font-mono uppercase text-gray-300">
              <tr>
                <th className="p-4 font-semibold">Date & Time</th>
                <th className="p-4 font-semibold">Type</th>
                <th className="p-4 font-semibold">Resources</th>
                <th className="p-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {history.length === 0 ? (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-gray-400">
                    No previous scans recorded. Run a scan above to start mapping attack paths.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4 font-mono text-gray-300">{formatScanDate(item)}</td>
                    <td className="p-4 font-medium text-white">{item.type}</td>
                    <td className="p-4 font-mono text-[#d9541e] font-semibold">{item.total_resources} resources</td>
                    <td className="p-4">
                      <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded text-[11px] font-mono font-medium">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SecurityScan;