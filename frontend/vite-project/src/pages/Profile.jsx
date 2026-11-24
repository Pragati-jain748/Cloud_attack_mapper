import React, { useState, useEffect } from 'react';
import { User, Shield, Cloud, Settings, Key, Bell, CheckCircle2, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://127.0.0.1:8000';

const Profile = () => {
  const navigate = useNavigate();
  const [userProfile, setUserProfile] = useState({
    email: localStorage.getItem('user_email') || 'en23cs304047@medicaps.ac.in',
    role: 'Security Analyst'
  });

  const [awsConn, setAwsConn] = useState({
    account_id: localStorage.getItem('aws_account_id') || '473366653243',
    role_arn: localStorage.getItem('aws_role_arn') || 'arn:aws:iam::473366653243:role/CloudAttackMapperReadRole',
    role_name: 'CloudAttackMapperReadRole',
    status: 'Connected',
    region: 'us-east-1'
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchProfileAndConnection();
  }, []);

  const fetchProfileAndConnection = async () => {
    setIsLoading(true);
    const userId = Number(localStorage.getItem('user_id') || 1);
    const storedEmail = localStorage.getItem('user_email');

    try {
      // 1. Fetch user profile
      const userRes = await fetch(`${API_BASE}/auth/me?user_id=${userId}&email=${storedEmail || ''}`);
      if (userRes.ok) {
        const uData = await userRes.json();
        setUserProfile(uData);
      }

      // 2. Fetch active AWS connection
      const awsRes = await fetch(`${API_BASE}/aws/connection?user_id=${userId}`);
      if (awsRes.ok) {
        const aData = await awsRes.json();
        setAwsConn(aData);
        if (aData.account_id) localStorage.setItem('aws_account_id', aData.account_id);
        if (aData.role_arn) localStorage.setItem('aws_role_arn', aData.role_arn);
      }
    } catch (err) {
      console.warn("Could not fetch remote profile:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-[1600px] text-white font-sans">
      <div className="pb-2 border-b border-white/10 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3eee3] mb-1">Profile & Settings</h1>
          <p className="text-xs text-gray-300">Manage account credentials, alert preferences, and connected AWS accounts.</p>
        </div>
        <button
          onClick={fetchProfileAndConnection}
          className="text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} /> Sync Profile
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: User Profile */}
        <div className="space-y-6">
          <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl p-6 text-center shadow-xl">
            <div className="w-20 h-20 bg-gradient-to-br from-[#d9541e] to-[#f3eee3] rounded-full mx-auto flex items-center justify-center mb-4 text-black font-extrabold shadow-md">
              <User size={36} />
            </div>
            <h2 className="text-base font-bold text-white capitalize">
              {userProfile.email ? userProfile.email.split('@')[0] : 'User'}
            </h2>
            <p className="text-xs text-[#d9541e] font-mono mt-0.5 mb-4">{userProfile.email}</p>
            <span className="inline-block bg-[#d9541e]/20 text-[#d9541e] border border-[#d9541e]/30 text-[10px] font-mono uppercase tracking-wider px-3 py-1 rounded-full font-semibold">
              {userProfile.role}
            </span>
          </div>

          <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl p-6 shadow-xl">
            <h3 className="text-xs font-mono uppercase tracking-wider text-gray-300 mb-4 border-b border-white/10 pb-2 font-semibold">
              Notifications & Alerts
            </h3>
            <ul className="space-y-4 text-xs">
              <li className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-gray-200">
                  <Bell size={15} className="text-gray-400"/>
                  <span>Real-time Attack Alerts</span>
                </div>
                <input type="checkbox" className="w-4 h-4 rounded accent-[#d9541e] cursor-pointer" defaultChecked />
              </li>
              <li className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-gray-200">
                  <Cloud size={15} className="text-gray-400"/>
                  <span>Configuration Drift Reports</span>
                </div>
                <input type="checkbox" className="w-4 h-4 rounded accent-[#d9541e] cursor-pointer" defaultChecked />
              </li>
              <li className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-gray-200">
                  <Shield size={15} className="text-gray-400"/>
                  <span>Automated Scan Summaries</span>
                </div>
                <input type="checkbox" className="w-4 h-4 rounded accent-[#d9541e] cursor-pointer" defaultChecked />
              </li>
            </ul>
          </div>
        </div>

        {/* Right Col: Active AWS Integration */}
        <div className="lg:col-span-2 border border-white/20 bg-[#111111]/85 backdrop-blur-md text-white rounded-2xl p-6 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-sm font-bold text-[#f3eee3] uppercase tracking-wider font-mono">
                  Active AWS STS Cross-Account Role
                </h3>
                <p className="text-xs text-gray-300 mt-1">
                  Live read-only STS assume role telemetry for CloudAttackMapper.
                </p>
              </div>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5 font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> {awsConn.status}
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">Target Account ID</label>
                <div className="p-3 bg-white/5 border border-white/10 rounded-xl font-mono text-xs text-white">
                  {awsConn.account_id}
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">IAM Role ARN</label>
                <div className="p-3 bg-white/5 border border-white/10 rounded-xl font-mono text-xs text-[#d9541e] break-all select-all font-semibold">
                  {awsConn.role_arn}
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-gray-400 mb-1">Attached Read-Only Policies</label>
                <div className="p-3 bg-white/5 border border-white/10 rounded-xl font-mono text-xs text-gray-300 space-y-1">
                  <div>• arn:aws:iam::aws:policy/SecurityAudit</div>
                  <div>• arn:aws:iam::aws:policy/AmazonEC2ReadOnlyAccess</div>
                  <div>• arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess</div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-white/10 flex justify-between items-center text-xs">
            <span className="text-gray-300 font-mono">Cross-Account Trust: CloudAttackMapperReader</span>
            <button 
              onClick={() => navigate('/dashboard/scan')}
              className="bg-gradient-to-r from-[#d9541e] to-[#f3eee3] hover:opacity-90 text-black px-4 py-2 rounded-xl font-bold transition-all cursor-pointer shadow-md"
            >
              Initiate Scanner
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Profile;