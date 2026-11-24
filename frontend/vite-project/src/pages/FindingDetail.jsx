import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert, Code, CheckSquare, Scissors, Cpu, FileText, CheckCircle2 } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

const FindingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const userId = Number(localStorage.getItem('user_id') || 1);

  const [finding, setFinding] = useState({
    id: id || 'RF-PATH-1',
    title: 'Public Ingress Route to Sensitive Asset',
    severity: 'High',
    source: 'GNN Path Engine',
    resource: 's3-customer-pii-production',
    explanation: 'An attacker could traverse from Internet ingress through exposed compute instances and over-privileged IAM roles to access sensitive crown jewel assets.',
    path: ['Internet', 'Security-Group-Public', 'EC2-Web-Server', 'IAM-Role-Admin', 'S3-Customer-Data']
  });

  useEffect(() => {
    fetchFindingDetail();
  }, [id]);

  const fetchFindingDetail = async () => {
    try {
      const res = await fetch(`${API_BASE}/findings/?user_id=${userId}`);
      if (res.ok) {
        const data = await res.json();
        const all = data.unified_findings || [];
        const match = all.find(f => f.id === id);
        if (match) {
          setFinding({
            id: match.id,
            title: match.title,
            severity: match.severity || 'High',
            source: match.source === 'gnn' ? 'GNN Path Engine' : match.source === 'isolation_forest' ? 'Isolation Forest (SHAP)' : 'Security Rule Check',
            resource: match.resource || 'AWS Resource',
            explanation: match.explanation || 'Statistical deviation from baseline configuration.',
            remediation: match.remediation || null,
            path: match.attack_path || ['Internet', 'Ingress-SecurityGroup', 'Compute-Node', match.resource]
          });
        }
      }
    } catch (err) {
      console.warn("Could not fetch finding details:", err);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl text-white font-sans">
      <button 
        onClick={() => navigate('/dashboard/risks')}
        className="flex items-center gap-2 text-xs font-semibold text-gray-300 hover:text-white transition-colors mb-2 cursor-pointer"
      >
        <ArrowLeft size={14} /> Back to Risk Findings
      </button>

      <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl">
        {/* Header */}
        <div className="p-6 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <span className="bg-red-500/20 text-red-300 border border-red-500/30 px-2.5 py-0.5 text-xs font-mono font-bold rounded">
              {finding.id}
            </span>
            <span className="bg-[#d9541e]/20 text-[#d9541e] border border-[#d9541e]/30 px-2.5 py-0.5 text-xs font-semibold rounded flex items-center gap-1.5">
              <Cpu size={12} className="text-[#d9541e]" /> Source: {finding.source}
            </span>
            <span className="bg-red-500/20 text-red-300 border border-red-500/30 px-2.5 py-0.5 text-xs font-bold rounded flex items-center gap-1">
              <ShieldAlert size={12} /> {finding.severity} Severity
            </span>
          </div>

          <h1 className="text-xl font-bold text-white mb-2">{finding.title}</h1>
          <p className="text-xs text-gray-300">
            Target Resource: <code className="bg-black/50 text-[#d9541e] px-2 py-0.5 rounded border border-white/10 font-mono text-[11px] ml-1">{finding.resource}</code>
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* Attack Story Section */}
          <section className="bg-black/80 border border-white/15 p-5 rounded-2xl shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#d9541e] mb-2 flex items-center gap-2 font-mono">
              <FileText size={15} /> Attack Story Narrative
            </h3>
            <blockquote className="text-sm font-medium text-gray-100 italic border-l-4 border-[#d9541e] pl-4 py-1 leading-relaxed">
              "{finding.explanation}"
            </blockquote>
          </section>

          {/* Exploit Chain Diagram */}
          <section>
            <h3 className="text-xs font-mono uppercase tracking-wider text-gray-300 mb-2 flex items-center gap-2 font-semibold">
              <Code size={14} className="text-[#d9541e]" /> Traversed Path Chain
            </h3>
            <div className="border border-white/10 bg-white/5 p-5 rounded-2xl flex items-center justify-center font-mono text-xs shadow-xs">
              <div className="flex flex-col items-center space-y-1">
                {finding.path.map((node, i) => (
                  <React.Fragment key={i}>
                    <div className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-xs ${
                      i === 0 ? 'bg-[#f3eee3] text-black font-bold' :
                      i === finding.path.length - 1 ? 'bg-red-500/20 text-red-300 border border-red-500/30 font-bold' :
                      'bg-gradient-to-r from-[#d9541e] to-[#f3eee3] text-black font-bold'
                    }`}>
                      {node}
                    </div>
                    {i < finding.path.length - 1 && (
                      <span className="text-gray-400 text-xs font-bold">↓</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </section>

          {/* Remediation - Styled with Exact Gradient */}
          <section className="border border-white/30 bg-gradient-to-br from-[#f3eee3] via-[#111111] to-[#d9541e] text-white p-6 rounded-2xl shadow-2xl">
            <h3 className="text-sm font-bold uppercase tracking-wider mb-2 flex items-center gap-2 font-mono text-white">
              <Scissors size={16} /> Recommended In-Memory Mitigation
            </h3>
            <p className="text-xs text-white/90 leading-relaxed mb-4">
              Simulate severance of this attack path safely. This action removes the traversal edge in our in-memory graph without making destructive alterations to your real AWS infrastructure.
            </p>
            <button 
              onClick={() => navigate('/dashboard/attack-paths')}
              className="bg-white hover:bg-gray-200 text-black font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition-all cursor-pointer shadow-md active:scale-95"
            >
              <CheckCircle2 size={14} className="text-emerald-600" /> Open What-If Simulator
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};

export default FindingDetail;