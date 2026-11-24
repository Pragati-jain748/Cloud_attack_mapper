import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { 
  ShieldAlert, 
  AlertTriangle, 
  Layers, 
  Server, 
  Activity, 
  ArrowRight,
  RefreshCw 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://127.0.0.1:8000';

const Dashboard = () => {
  const navigate = useNavigate();
  const userId = Number(localStorage.getItem('user_id') || 1);
  const accountId = localStorage.getItem('aws_account_id') || '473366653243';

  const [isLoading, setIsLoading] = useState(true);
  const [totalResources, setTotalResources] = useState(13);
  const [highRisks, setHighRisks] = useState(5);
  const [mediumRisks, setMediumRisks] = useState(0);
  const [lowRisks, setLowRisks] = useState(2);
  const [findingsList, setFindingsList] = useState([]);
  const [riskData, setRiskData] = useState([
    { name: 'IAM Roles', High: 1, Medium: 0, Low: 0 },
    { name: 'S3 Buckets', High: 1, Medium: 0, Low: 1 },
    { name: 'EC2 Instances', High: 1, Medium: 0, Low: 0 },
    { name: 'Security Grp', High: 1, Medium: 1, Low: 0 },
  ]);
  const [postureScore, setPostureScore] = useState(48);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch real findings
      const findingsRes = await fetch(`${API_BASE}/findings/?user_id=${userId}`);
      let allFindings = [];
      if (findingsRes.ok) {
        const fData = await findingsRes.json();
        allFindings = fData.unified_findings || [];
        setFindingsList(allFindings);

        if (fData.total_cloud_resources) {
          setTotalResources(fData.total_cloud_resources);
        }

        const summary = fData.summary || {};
        const high = summary.Critical !== undefined && summary.High !== undefined
          ? summary.Critical + summary.High
          : allFindings.filter(f => f.severity === 'High' || f.severity === 'Critical').length;
        const medium = summary.Medium !== undefined
          ? summary.Medium
          : allFindings.filter(f => f.severity === 'Medium').length;
        const low = summary.Low !== undefined
          ? summary.Low
          : allFindings.filter(f => f.severity === 'Low').length;

        setHighRisks(high);
        setMediumRisks(medium);
        setLowRisks(low);

        // Calculate dynamic security posture score
        const score = Math.max(15, Math.min(95, 100 - (high * 14 + medium * 6 + low * 2)));
        setPostureScore(score);

        // Calculate per-service breakdown
        const breakdown = {
          'IAM Roles': { High: 0, Medium: 0, Low: 0 },
          'S3 Buckets': { High: 0, Medium: 0, Low: 0 },
          'EC2 Instances': { High: 0, Medium: 0, Low: 0 },
          'Security Grp': { High: 0, Medium: 0, Low: 0 },
          'Databases': { High: 0, Medium: 0, Low: 0 },
        };

        allFindings.forEach(f => {
          const res = (f.resource || '').toLowerCase();
          const title = (f.title || '').toLowerCase();
          const sev = f.severity === 'Critical' ? 'High' : (f.severity || 'Medium');

          if (res.includes('role') || title.includes('iam') || title.includes('admin')) {
            breakdown['IAM Roles'][sev] = (breakdown['IAM Roles'][sev] || 0) + 1;
          } else if (res.includes('s3') || res.includes('bucket') || title.includes('bucket')) {
            breakdown['S3 Buckets'][sev] = (breakdown['S3 Buckets'][sev] || 0) + 1;
          } else if (res.includes('inst-') || res.includes('ec2') || title.includes('ec2')) {
            breakdown['EC2 Instances'][sev] = (breakdown['EC2 Instances'][sev] || 0) + 1;
          } else if (res.includes('db') || res.includes('rds') || title.includes('database')) {
            breakdown['Databases'][sev] = (breakdown['Databases'][sev] || 0) + 1;
          } else {
            breakdown['Security Grp'][sev] = (breakdown['Security Grp'][sev] || 0) + 1;
          }
        });

        const chartArr = Object.keys(breakdown).map(k => ({
          name: k,
          High: breakdown[k].High,
          Medium: breakdown[k].Medium,
          Low: breakdown[k].Low
        }));
        setRiskData(chartArr);
      }

      // 2. Fallback resource count verification
      const resCountRes = await fetch(`${API_BASE}/scan/resources?user_id=${userId}`);
      if (resCountRes.ok) {
        const rData = await resCountRes.json();
        const total = (rData.iam_roles?.length || 0) +
                      (rData.s3_buckets?.length || 0) +
                      (rData.ec2_instances?.length || 0) +
                      (rData.security_groups?.length || 0) +
                      (rData.rds_databases?.length || 0);
        if (total > 0) setTotalResources(total);
      }
    } catch (err) {
      console.warn("Could not load dashboard data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const scoreChartData = [
    { name: 'Score', value: postureScore },
    { name: 'Remaining', value: 100 - postureScore },
  ];

  const COLOR_HIGH = '#ef4444';
  const COLOR_MEDIUM = '#d9541e';
  const COLOR_LOW = '#f3eee3';

  return (
    <div className="space-y-6 pb-12 max-w-[1600px] text-white font-sans">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3eee3]">Posture Overview</h1>
          <p className="text-xs text-gray-200 mt-1">
            Real-time security posture, multi-hop attack paths, and anomaly detections for AWS Account <span className="font-mono text-[#d9541e] font-semibold">{accountId}</span>.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={loadDashboardData}
            className="border border-white/15 bg-white/10 hover:bg-white/20 text-white font-medium px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} /> Refresh
          </button>
          <button 
            onClick={() => navigate('/dashboard/scan')}
            className="bg-gradient-to-r from-[#d9541e] to-[#f3eee3] hover:opacity-90 text-black font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition-all shadow-md cursor-pointer"
          >
            <Activity size={15} /> Run Security Scan
          </button>
        </div>
      </div>

      {/* 4 STAT CARDS - Featuring Color Gradient */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Card 1: AWS Resources */}
        <div 
          onClick={() => navigate('/dashboard/resources')}
          className="border border-white/15 hover:border-white/30 bg-[#111111]/80 backdrop-blur-md text-white p-6 rounded-2xl transition-all cursor-pointer group shadow-xl flex flex-col justify-between"
          title="Click to view all discovered AWS resources"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">AWS Resources</p>
              <h3 className="text-4xl font-extrabold text-white">{totalResources}</h3>
              <p className="text-[11px] text-gray-300 mt-1">Discovered in Account</p>
            </div>
            <div className="bg-[#d9541e]/20 p-2.5 rounded-xl text-[#d9541e] group-hover:scale-105 transition-transform border border-[#d9541e]/30">
              <Server size={22} />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-[#d9541e] group-hover:text-white font-medium">
            <span>Explore all resources</span>
            <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Card 2: High Risks - Exactly Styled with Gradient Palette */}
        <div 
          onClick={() => navigate('/dashboard/risks')}
          className="border border-white/30 hover:border-white/40 bg-gradient-to-br from-[#f3eee3] via-[#111111] to-[#d9541e] text-white p-6 rounded-2xl transition-all cursor-pointer group shadow-2xl flex flex-col justify-between"
          title="Click to inspect prioritized risk findings"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-white/80 uppercase tracking-wider mb-2">High / Critical</p>
              <div className="flex items-baseline gap-3">
                <h3 className="text-4xl font-extrabold text-white">{highRisks}</h3>
                <span className="text-xs font-bold text-white bg-black/50 border border-white/30 px-2 py-0.5 rounded backdrop-blur-xs">
                  Action Required
                </span>
              </div>
            </div>
            <div className="bg-black/50 p-2.5 rounded-xl text-[#f3eee3] group-hover:scale-105 transition-transform border border-white/25">
              <ShieldAlert size={22} />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-[11px] text-white/90 group-hover:text-white font-medium">
            <span>Investigate findings</span>
            <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Card 3: Medium / Low Risks */}
        <div 
          onClick={() => navigate('/dashboard/risks')}
          className="border border-white/15 hover:border-white/30 bg-[#111111]/80 backdrop-blur-md text-white p-6 rounded-2xl transition-all cursor-pointer group shadow-xl flex flex-col justify-between select-none"
          title="Click to review medium and low risks"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 select-none cursor-default">Medium & Low</p>
              <div className="flex items-baseline gap-3">
                <h3 className="text-4xl font-extrabold text-white select-none cursor-default">{mediumRisks + lowRisks}</h3>
                <span className="text-xs font-semibold text-amber-300 bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 rounded select-none">
                  {mediumRisks} Med • {lowRisks} Low
                </span>
              </div>
            </div>
            <div className="bg-amber-500/20 p-2.5 rounded-xl text-amber-400 group-hover:scale-105 transition-transform border border-amber-500/30">
              <AlertTriangle size={22} />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-amber-400 group-hover:text-amber-300 font-medium">
            <span>Review detections</span>
            <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Card 4: Posture Score */}
        <div 
          onClick={() => navigate('/dashboard/attack-paths')}
          className="border border-white/15 hover:border-white/30 bg-[#111111]/80 backdrop-blur-md text-white p-6 rounded-2xl transition-all cursor-pointer group shadow-xl flex flex-col justify-between select-none"
          title="Click to simulate attack path mitigations"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 select-none cursor-default">Posture Score</p>
              <h3 className="text-4xl font-extrabold text-[#f3eee3] mb-1 select-none cursor-default">{postureScore} / 100</h3>
              <span className="text-xs text-gray-300 select-none cursor-default">CloudMapper GNN Index</span>
            </div>
            <div className="bg-[#d9541e]/20 border border-[#d9541e]/30 p-2.5 rounded-xl text-[#d9541e] group-hover:scale-105 transition-transform">
              <Layers size={22} />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-[#d9541e] group-hover:text-orange-300 font-medium">
            <span>Simulate mitigations</span>
            <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

      </div>

      {/* RISK DISTRIBUTION CHART */}
      <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl p-6 mt-6 shadow-xl">
        <h3 className="text-lg font-bold text-white mb-6">Risk Distribution by Service</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={riskData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.08)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#cbd5e1', fontSize: 13, fontWeight: 500 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Tooltip 
                cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }} 
                contentStyle={{ backgroundColor: '#111111', borderColor: 'rgba(255, 255, 255, 0.2)', borderRadius: '12px', color: '#fff', fontSize: '12px' }} 
              />
              <Bar dataKey="High" stackId="a" fill={COLOR_HIGH} radius={[0, 0, 0, 0]} />
              <Bar dataKey="Medium" stackId="a" fill={COLOR_MEDIUM} radius={[0, 0, 0, 0]} />
              <Bar dataKey="Low" stackId="a" fill={COLOR_LOW} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* BOTTOM ROW: RECENT FINDINGS & SECURITY SCORE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        
        {/* Recent Findings (2 Columns) */}
        <div className="lg:col-span-2 border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl flex flex-col shadow-xl">
          <div className="p-6 border-b border-white/10 flex justify-between items-center">
            <h3 className="text-lg font-bold text-white">Live Prioritized Findings</h3>
            <button 
              onClick={() => navigate('/dashboard/risks')}
              className="text-sm font-semibold text-[#d9541e] hover:text-orange-300 flex items-center gap-1 transition-colors cursor-pointer"
            >
              View all ({findingsList.length}) <ArrowRight size={15} />
            </button>
          </div>
          
          <div className="p-6 space-y-3.5">
            {findingsList.slice(0, 4).map((item, i) => (
              <div 
                key={i} 
                className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10 hover:border-white/20 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-white text-xs">{item.title}</h4>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono border bg-white/10 text-gray-200 border-white/15">
                      {item.source}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span className="font-mono text-gray-300 text-[11px] truncate max-w-xs">{item.resource}</span>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider ${
                  item.severity === 'High' || item.severity === 'Critical'
                    ? 'bg-red-500/20 text-red-300 border border-red-500/30' 
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}>
                  {item.severity}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Security Score (1 Column) */}
        <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl p-6 flex flex-col items-center justify-center text-center select-none shadow-xl">
          <h3 className="text-lg font-bold text-white w-full text-left mb-4 select-none cursor-default">Posture Score</h3>
          
          <div className="h-44 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={scoreChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={80}
                  startAngle={90}
                  endAngle={-270}
                  dataKey="value"
                  stroke="none"
                >
                  <Cell fill={postureScore > 60 ? '#10b981' : COLOR_HIGH} />
                  <Cell fill="rgba(255, 255, 255, 0.1)" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-5xl font-extrabold text-white">{postureScore}</span>
              <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider mt-1">/ 100</span>
            </div>
          </div>

          <div className="mt-4">
            <span className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider ${
              postureScore > 60 
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                : 'bg-red-500/20 text-red-300 border border-red-500/30'
            }`}>
              {postureScore > 60 ? 'Healthy Posture' : 'High Risk Exposure'}
            </span>
            <p className="text-xs text-gray-300 mt-3 max-w-xs leading-relaxed">
              {highRisks} high-risk attack routes detected. Review and simulate remediations in the Attack Paths module.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Dashboard;