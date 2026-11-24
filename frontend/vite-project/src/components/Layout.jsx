import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  LayoutDashboard,
  List,
  Network,
  HardDrive,
  Bell,
  LogOut,
  ScanSearch,
  BrainCircuit,
  FileText,
  User,
  Search,
  ChevronDown,
  Zap,
  ArrowRight
} from 'lucide-react';
import AttackAlertToast from './AttackAlertToast';

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Attack Alert State
  const [activeAlert, setActiveAlert] = useState(null);
  const [unreadCount, setUnreadCount] = useState(1);
  const [showBellDropdown, setShowBellDropdown] = useState(false);
  const bellRef = useRef(null);

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
    { name: 'Risk Findings', path: '/dashboard/risks', icon: <List size={18} /> },
    { name: 'Attack Paths', path: '/dashboard/attack-paths', icon: <Network size={18} /> },
    { name: 'Resource Explorer', path: '/dashboard/resources', icon: <HardDrive size={18} /> },
    { name: 'Alerts', path: '/dashboard/alerts', icon: <Bell size={18} /> },
    { name: 'Security Scanner', path: '/dashboard/scan', icon: <ScanSearch size={18} /> },
    { name: 'AI Risk Analysis', path: '/dashboard/analysis', icon: <BrainCircuit size={18} /> },
    { name: 'Reports', path: '/dashboard/reports', icon: <FileText size={18} /> },
    { name: 'Profile & Settings', path: '/dashboard/profile', icon: <User size={18} /> },
  ];

  const currentNav = navItems.find(item => item.path === location.pathname);

  // Trigger attack alert popup (on button click)
  const triggerAttackAlert = () => {
    setActiveAlert({
      id: Date.now(),
      path: 'Internet ➔ EC2 ➔ S3-Customer-Data'
    });
    setUnreadCount(prev => prev + 1);
  };

  // Disconnect AWS connection and log out user
  const handleDisconnect = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_id');
    localStorage.removeItem('aws_account_id');
    localStorage.removeItem('aws_role_arn');
    localStorage.removeItem('cam_last_scan_time');
    localStorage.removeItem('cam_last_scan_formatted');
    navigate('/login', { replace: true });
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setShowBellDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="flex h-screen bg-transparent text-white font-sans selection:bg-[#d9541e] selection:text-white">
      
      {/* Real-time Attack Alert Popup */}
      <AttackAlertToast 
        alert={activeAlert} 
        onClose={() => setActiveAlert(null)} 
      />

      {/* Sidebar - Deep Stark Black with Burnt Orange Active Pill */}
      <aside className="w-60 border-r border-white/10 flex flex-col justify-between bg-[#111111]/95 backdrop-blur-xl shrink-0 text-white shadow-2xl">
        <div>
          {/* Logo */}
          <div className="h-16 flex items-center px-6 border-b border-white/10">
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <ShieldAlert size={22} className="text-[#d9541e]" />
              <span className="font-bold text-base tracking-tight text-[#f3eee3] uppercase">CloudMapper</span>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#d9541e] to-[#f3eee3] text-black font-bold shadow-md'
                      : 'text-gray-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span className={isActive ? 'text-black' : 'text-gray-400'}>{item.icon}</span>
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Disconnect */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleDisconnect}
            className="flex items-center gap-2.5 text-sm font-medium text-gray-400 hover:text-red-400 transition-colors w-full text-left cursor-pointer"
            title="Disconnect AWS connection and log out"
          >
            <LogOut size={18} />
            <span>Disconnect</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-transparent">
        {/* Top Header */}
        <header className="h-16 border-b border-white/10 flex items-center px-8 justify-between bg-[#111111]/60 backdrop-blur-md sticky top-0 z-20 shrink-0 text-white shadow-sm">
          <h2 className="text-base font-bold text-[#f3eee3]">
            {currentNav?.name || 'Dashboard'}
          </h2>
          
          <div className="flex items-center gap-3.5">
            {/* Live Attack Simulator Button */}
            <button 
              onClick={triggerAttackAlert}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs active:scale-95 cursor-pointer"
              title="Simulate a real-time cloud attack incident"
            >
              <Zap size={13} className="text-red-400 animate-pulse" />
              <span>Simulate Attack</span>
            </button>

            {/* Notification Bell */}
            <div className="relative" ref={bellRef}>
              <button 
                onClick={() => {
                  setShowBellDropdown(!showBellDropdown);
                  setUnreadCount(0);
                }}
                className="relative p-2 rounded-lg bg-white/10 border border-white/15 hover:border-white/30 text-gray-300 hover:text-white transition-colors cursor-pointer"
                title="Incident Notifications"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#d9541e] text-white font-mono text-[9px] font-bold flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {showBellDropdown && (
                <div className="absolute right-0 mt-2 w-80 bg-[#111111]/95 border border-white/15 rounded-xl shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150 text-white backdrop-blur-xl">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-2">
                    <span className="text-xs font-bold text-[#f3eee3] uppercase tracking-wider">Security Incidents</span>
                    <span className="font-mono text-[10px] bg-red-500/20 text-red-300 border border-red-500/30 px-1.5 py-0.5 rounded font-bold uppercase">
                      Live Feed
                    </span>
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    <div 
                      onClick={() => {
                        setShowBellDropdown(false);
                        navigate('/dashboard/attack-paths');
                      }}
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer transition-colors"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-mono text-[10px] font-bold text-red-400 uppercase bg-red-500/20 px-1.5 py-0.2 rounded border border-red-500/30">
                          High Risk
                        </span>
                        <span className="font-mono text-[10px] text-gray-400">Just now</span>
                      </div>
                      <h5 className="text-xs font-semibold text-white">Lateral Movement Attempt</h5>
                      <p className="text-[11px] text-gray-300 font-mono mt-0.5 truncate">
                        Internet ➔ EC2 ➔ S3-Customer-Data
                      </p>
                    </div>

                    <div 
                      onClick={() => {
                        setShowBellDropdown(false);
                        navigate('/dashboard/alerts');
                      }}
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer transition-colors"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-mono text-[10px] font-bold text-[#d9541e] uppercase bg-[#d9541e]/20 px-1.5 py-0.2 rounded border border-[#d9541e]/30">
                          Medium Risk
                        </span>
                        <span className="font-mono text-[10px] text-gray-400">3h ago</span>
                      </div>
                      <h5 className="text-xs font-semibold text-white">Security Group Ingress Drift</h5>
                      <p className="text-[11px] text-gray-300 font-mono mt-0.5 truncate">
                        Port 22 opened to 0.0.0.0/0
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 mt-2 border-t border-white/10 text-center">
                    <button 
                      onClick={() => {
                        setShowBellDropdown(false);
                        navigate('/dashboard/alerts');
                      }}
                      className="text-xs font-semibold text-[#d9541e] hover:text-orange-300 transition-colors flex items-center justify-center gap-1 w-full"
                    >
                      View all alerts <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Search Bar */}
            <div className="hidden md:flex items-center bg-white/10 border border-white/15 rounded-lg px-3 py-1.5 focus-within:border-[#d9541e] transition-colors">
              <Search size={14} className="text-gray-400 mr-2 shrink-0" />
              <input 
                type="text" 
                placeholder="Search resources, findings..." 
                className="bg-transparent border-none outline-none text-xs text-white placeholder-gray-400 w-48 font-normal"
              />
            </div>

            {/* Account Switcher */}
            <div className="flex items-center gap-2 cursor-pointer bg-white/10 border border-white/15 hover:border-white/30 transition-colors px-3 py-1.5 rounded-lg text-xs">
              <div className="flex flex-col text-left">
                <span className="font-semibold text-white">
                  {localStorage.getItem('aws_account_id') ? `AWS: ${localStorage.getItem('aws_account_id')}` : 'aws-prod-08912'}
                </span>
                <span className="text-[10px] text-gray-300 font-mono">us-east-1</span>
              </div>
              <ChevronDown size={14} className="text-gray-400 ml-1" />
            </div>

            {/* Avatar Profile with Gradient */}
            <div 
              onClick={() => navigate('/dashboard/profile')}
              className="w-8 h-8 rounded-full bg-gradient-to-br from-[#d9541e] to-[#f3eee3] text-black font-extrabold flex items-center justify-center text-xs uppercase cursor-pointer hover:opacity-90 transition-opacity shadow-sm"
              title="Profile & Settings"
            >
              {(localStorage.getItem('user_email') || 'U')[0]}
            </div>
          </div>
        </header>

        {/* Scrollable Main Body */}
        <div className="flex-1 overflow-y-auto p-8 max-w-[1500px] w-full mx-auto bg-transparent">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;