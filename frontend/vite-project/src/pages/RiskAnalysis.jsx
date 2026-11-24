import React, { useState, useEffect } from 'react';
import { Brain, Cpu, ArrowRight, ShieldAlert, Sparkles, FileText, CheckCircle2, RefreshCw } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

const RiskAnalysis = () => {
  const [selectedPathIndex, setSelectedPathIndex] = useState(0);
  const [attackPaths, setAttackPaths] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const userId = Number(localStorage.getItem('user_id') || 1);
  const accountId = localStorage.getItem('aws_account_id') || '473366653243';

  useEffect(() => {
    fetchRiskAnalysisData();
  }, []);

  const fetchRiskAnalysisData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/findings/?user_id=${userId}`);
      if (res.ok) {
        const data = await res.json();
        
        // 1. Process Attack Path findings
        const paths = (data.attack_path_findings || []).map(p => ({
          id: p.id,
          title: p.title,
          severity: p.severity || 'High',
          nodes: p.attack_path || [],
          story: p.attack_story?.narrative || p.explanation || 'Lateral movement route identified to target asset.',
          chain: (p.attack_story?.steps || []).map(s => ({
            title: s.node,
            desc: s.action || s.description
          }))
        }));
        setAttackPaths(paths);

        // 2. Process Configuration Drift Anomalies (Isolation Forest + SHAP)
        const anoms = (data.anomalies_detected || []).map(a => ({
          id: `ANOM-${absHash(a.resource_id)}`,
          resource: a.resource_id,
          type: a.type || 'Cloud Resource',
          severity: 'High',
          anomalyScore: a.anomaly_score !== undefined ? a.anomaly_score : -0.385,
          reason: a.reason,
          shapFeatures: (a.anomaly_reasons || []).map(r => {
            const rawVal = parseFloat(r.shap_value) || 0.35;
            return {
              name: r.feature,
              val: r.shap_value,
              pct: Math.min(95, Math.max(30, Math.round(Math.abs(rawVal) * 160))),
              desc: r.explanation
            };
          })
        }));
        setAnomalies(anoms);
      }
    } catch (err) {
      console.warn("Could not load AI Risk Analysis data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const absHash = (str) => {
    let hash = 0;
    for (let i = 0; i < (str || '').length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) % 1000;
  };

  const currentPath = attackPaths[selectedPathIndex] || attackPaths[0];

  return (
    <div className="space-y-6 pb-12 max-w-[1500px] text-white font-sans">
      
      {/* Header */}
      <div className="pb-3 border-b border-white/10 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3eee3] flex items-center gap-2">
            AI Risk Analysis & SHAP Explainability
          </h1>
          <p className="text-xs text-gray-300 mt-1">
            Deterministic attack path narratives (GNN) and feature drift attributions (Isolation Forest + TreeExplainer) for Account <span className="font-mono text-[#d9541e] font-semibold">{accountId}</span>.
          </p>
        </div>
        <button
          onClick={fetchRiskAnalysisData}
          className="text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* SECTION 1: ATTACK STORY */}
      <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-[#d9541e]" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              Generated Attack Story
            </h2>
          </div>

          {/* Target Tabs */}
          {attackPaths.length > 0 && (
            <div className="flex gap-2">
              {attackPaths.map((path, idx) => (
                <button
                  key={path.id}
                  onClick={() => setSelectedPathIndex(idx)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                    selectedPathIndex === idx
                      ? 'bg-gradient-to-r from-[#d9541e] to-[#f3eee3] text-black font-bold shadow-md'
                      : 'bg-black/50 hover:bg-white/10 text-gray-300 border border-white/10'
                  }`}
                >
                  {path.nodes[path.nodes.length - 1] || `Target ${idx + 1}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {currentPath ? (
          <>
            {/* Story Box */}
            <div className="p-5 bg-black/80 text-white border border-white/15 rounded-2xl mb-6 shadow-sm">
              <span className="text-[10px] uppercase tracking-wider text-[#d9541e] font-bold block mb-1 font-mono">
                Plain Language Narrative:
              </span>
              <p className="text-sm font-medium text-gray-100 italic leading-relaxed border-l-4 border-[#d9541e] pl-4 py-1">
                "{currentPath.story}"
              </p>
            </div>

            {/* Stepped Attack Chain */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              {currentPath.chain.map((step, idx) => (
                <div key={idx} className="relative">
                  <div className="border border-white/10 bg-white/5 p-3.5 rounded-xl text-center h-full flex flex-col justify-between shadow-xs">
                    <div>
                      <span className="text-[10px] text-gray-400 font-mono block mb-1">
                        Step {idx + 1}
                      </span>
                      <h4 className="font-mono text-xs font-bold text-white truncate" title={step.title}>
                        {step.title}
                      </h4>
                    </div>
                    <span className="text-[10px] text-[#d9541e] font-semibold mt-2 bg-[#d9541e]/15 border border-[#d9541e]/25 py-0.5 rounded px-1.5">
                      {step.desc}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-xs text-gray-400">
            {isLoading ? 'Generating attack narratives...' : 'No attack paths detected in the current cloud configuration.'}
          </p>
        )}
      </div>

      {/* SECTION 2: SHAP FEATURE ATTRIBUTION */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Brain size={18} className="text-[#d9541e]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Configuration Drift & Key Reasons (Isolation Forest + SHAP)
          </h2>
        </div>

        {anomalies.length === 0 ? (
          <div className="p-8 border border-white/15 bg-[#111111]/80 rounded-2xl text-center text-xs text-gray-400 shadow-xl">
            {isLoading ? 'Running Isolation Forest & TreeExplainer evaluation...' : 'No atypical configurations flagged. All resources match baseline.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {anomalies.map((anom, idx) => {
              const isGradientCard = idx % 2 === 1; // Middle card uses full gradient
              
              if (isGradientCard) {
                return (
                  <div 
                    key={anom.id} 
                    className="border border-white/30 bg-gradient-to-br from-[#f3eee3] via-[#111111] to-[#d9541e] text-white rounded-2xl p-6 shadow-2xl flex flex-col justify-between transition-all"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-black/50 text-[#f3eee3] border border-white/30 font-bold">
                          {anom.type}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-black/60 text-white border border-white/30 shadow-xs">
                          Score: {anom.anomalyScore}
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-white truncate font-mono" title={anom.resource}>
                        {anom.resource}
                      </h3>

                      {/* SHAP Feature Attribution Factors */}
                      <div className="mt-4 pt-3 border-t border-white/20">
                        <div className="text-xs font-semibold text-white/90 mb-2.5">
                          Why this is anomalous (SHAP factors):
                        </div>

                        <div className="space-y-2.5">
                          {anom.shapFeatures.map((feat, fIdx) => (
                            <div key={fIdx} className="bg-black/40 p-2.5 rounded-xl border border-white/15">
                              <div className="flex justify-between text-[11px] mb-1 font-mono">
                                <span className="text-white font-medium">{feat.name}</span>
                                <span className="text-[#f3eee3] font-bold">{feat.val}</span>
                              </div>
                              <div className="w-full bg-white/20 rounded-full h-1.5 mb-1.5">
                                <div 
                                  className="bg-[#d9541e] h-1.5 rounded-full" 
                                  style={{ width: `${feat.pct}%` }}
                                />
                              </div>
                              <p className="text-[10px] text-gray-200 leading-tight">{feat.desc}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              // Dark Glass Card
              return (
                <div 
                  key={anom.id} 
                  className="border border-white/15 bg-[#111111]/85 backdrop-blur-md text-white rounded-2xl p-6 shadow-xl flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#d9541e]/20 text-[#d9541e] border border-[#d9541e]/30 font-bold">
                        {anom.type}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                        Score: {anom.anomalyScore}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-white truncate font-mono" title={anom.resource}>
                      {anom.resource}
                    </h3>

                    {/* SHAP Feature Attribution Factors */}
                    <div className="mt-4 pt-3 border-t border-white/10">
                      <div className="text-xs font-semibold text-gray-300 mb-2.5">
                        Why this is anomalous (SHAP factors):
                      </div>

                      <div className="space-y-2.5">
                        {anom.shapFeatures.map((feat, fIdx) => (
                          <div key={fIdx} className="bg-white/5 p-2.5 rounded-xl border border-white/10">
                            <div className="flex justify-between text-[11px] mb-1 font-mono">
                              <span className="text-amber-300 font-medium">{feat.name}</span>
                              <span className="text-[#d9541e] font-bold">{feat.val}</span>
                            </div>
                            <div className="w-full bg-white/10 rounded-full h-1.5 mb-1.5">
                              <div 
                                className="bg-gradient-to-r from-[#d9541e] to-[#f3eee3] h-1.5 rounded-full" 
                                style={{ width: `${feat.pct}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-gray-400 leading-tight">{feat.desc}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};

export default RiskAnalysis;