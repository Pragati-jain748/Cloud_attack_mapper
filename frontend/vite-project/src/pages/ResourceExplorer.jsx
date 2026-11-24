import React, { useState, useEffect } from 'react';
import { Search, Server, Database, Key, Cloud, Shield, RefreshCw } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

const ResourceExplorer = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [resources, setResources] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const userId = Number(localStorage.getItem('user_id') || 1);
  const accountId = localStorage.getItem('aws_account_id') || '473366653243';

  useEffect(() => {
    fetchResources();
  }, []);

  const fetchResources = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/scan/resources?user_id=${userId}`);
      if (res.ok) {
        const data = await res.json();
        const list = [];

        (data.ec2_instances || []).forEach(inst => {
          list.push({
            id: inst.id,
            name: inst.id,
            type: 'EC2 Instance',
            region: 'us-east-1',
            status: inst.is_public_facing ? 'Public IP' : 'Private Subnet',
            risks: inst.is_public_facing ? 1 : 0
          });
        });

        (data.s3_buckets || []).forEach(b => {
          list.push({
            id: b.id,
            name: b.id,
            type: 'S3 Bucket',
            region: 'us-east-1',
            status: b.is_public ? 'Public Access' : 'Private Bucket',
            risks: b.is_public ? 2 : 0
          });
        });

        (data.iam_roles || []).forEach(role => {
          list.push({
            id: role.arn || role.id,
            name: role.id,
            type: 'IAM Role',
            region: 'global',
            status: role.has_admin_privileges ? 'Admin Privileges' : 'Scoped Policy',
            risks: role.has_admin_privileges ? 2 : 0
          });
        });

        (data.security_groups || []).forEach(sg => {
          list.push({
            id: sg.id,
            name: sg.name || sg.id,
            type: 'Security Group',
            region: 'us-east-1',
            status: sg.open_to_internet ? 'Open 0.0.0.0/0' : 'Restricted Ingress',
            risks: sg.open_to_internet ? 1 : 0
          });
        });

        (data.rds_databases || []).forEach(db => {
          list.push({
            id: db.id,
            name: db.id,
            type: 'RDS Database',
            region: 'us-east-1',
            status: db.is_public ? 'Publicly Accessible' : 'Private Subnet',
            risks: db.is_public ? 2 : 0
          });
        });

        setResources(list);
      }
    } catch (err) {
      console.warn("Could not fetch resources:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'EC2 Instance': return <Server size={16} className="text-[#d9541e]" />;
      case 'S3 Bucket': return <Database size={16} className="text-[#f3eee3]" />;
      case 'IAM Role': return <Key size={16} className="text-purple-400" />;
      case 'Security Group': return <Shield size={16} className="text-emerald-400" />;
      case 'RDS Database': return <Database size={16} className="text-cyan-400" />;
      default: return <Server size={16} className="text-gray-400" />;
    }
  };

  const filteredResources = resources.filter(r => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = r.name.toLowerCase().includes(term) || r.id.toLowerCase().includes(term);
    const matchesFilter = filterType === 'All' || r.type === filterType;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6 max-w-[1600px] text-white font-sans">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-2 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f3eee3]">Resource Explorer</h1>
          <p className="text-xs text-gray-300 mt-1">
            Real inventory and security attributes of indexed AWS resources for Account <span className="font-mono text-[#d9541e] font-semibold">{accountId}</span>.
          </p>
        </div>
        <button
          onClick={fetchResources}
          className="text-xs bg-white/10 hover:bg-white/20 text-white border border-white/15 px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text" 
            placeholder="Search resources by name or ID..." 
            className="w-full border border-white/15 bg-[#111111]/80 backdrop-blur-md p-2.5 pl-10 rounded-xl text-xs text-[#f3eee3] placeholder-gray-400 focus:outline-none focus:border-[#d9541e] transition-colors shadow-xs"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <select 
          className="border border-white/15 bg-[#111111]/80 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#f3eee3] focus:outline-none focus:border-[#d9541e] cursor-pointer shadow-xs"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="All" className="bg-[#111111] text-[#f3eee3]">All Resource Types ({resources.length})</option>
          <option value="IAM Role" className="bg-[#111111] text-[#f3eee3]">IAM Roles</option>
          <option value="S3 Bucket" className="bg-[#111111] text-[#f3eee3]">S3 Buckets</option>
          <option value="EC2 Instance" className="bg-[#111111] text-[#f3eee3]">EC2 Instances</option>
          <option value="Security Group" className="bg-[#111111] text-[#f3eee3]">Security Groups</option>
          <option value="RDS Database" className="bg-[#111111] text-[#f3eee3]">RDS Databases</option>
        </select>
      </div>

      <div className="border border-white/15 bg-[#111111]/80 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl">
        <table className="w-full text-left">
          <thead className="bg-white/5 border-b border-white/10 text-xs font-mono uppercase text-gray-300">
            <tr>
              <th className="p-4 font-semibold">Resource ID</th>
              <th className="p-4 font-semibold">Type</th>
              <th className="p-4 font-semibold">Region</th>
              <th className="p-4 font-semibold">Exposure / Policy</th>
              <th className="p-4 font-semibold text-center">Threat Level</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-xs">
            {filteredResources.length === 0 ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-gray-400">
                  {isLoading ? 'Scanning indexed cloud resources...' : 'No matching resources found.'}
                </td>
              </tr>
            ) : (
              filteredResources.map((res) => (
                <tr key={res.id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-mono font-medium text-[#f3eee3] max-w-xs truncate" title={res.id}>
                    {res.id}
                  </td>
                  <td className="p-4">
                    <span className="flex items-center gap-2 text-gray-200 font-medium">
                      {getIcon(res.type)} {res.type}
                    </span>
                  </td>
                  <td className="p-4 font-mono text-gray-400">{res.region}</td>
                  <td className="p-4">
                    <span className="font-mono text-xs text-gray-300 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                      {res.status}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    {res.risks > 0 ? (
                      <span className="bg-red-500/20 text-red-300 border border-red-500/30 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold">
                        {res.risks} High Risk
                      </span>
                    ) : (
                      <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium">
                        Standard
                      </span>
                    )}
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

export default ResourceExplorer;