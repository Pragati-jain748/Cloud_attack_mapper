import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  ChevronDown, 
  Sparkles, 
  Globe, 
  Server, 
  Database, 
  ArrowRight, 
  BrainCircuit, 
  Terminal, 
  CheckCircle2 
} from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

  const handleCardClick = () => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-white font-sans selection:bg-[#d9541e] selection:text-white pb-20">

      {/* Navbar */}
      <nav className="flex items-center justify-between px-8 py-6 max-w-[1400px] mx-auto">
        <div className="flex items-center gap-2 text-white cursor-pointer" onClick={() => navigate('/')}>
          <Shield size={24} className="text-[#d9541e]" />
          <span className="text-xl font-bold tracking-tight uppercase text-[#f3eee3]">CloudMapper</span>
        </div>

        <div className="flex items-center gap-6">
          <button
            onClick={() => navigate('/login')}
            className="text-sm font-semibold tracking-wide hover:text-[#d9541e] transition-colors"
          >
            LOG IN
          </button>
          <button
            onClick={() => navigate('/login')}
            className="px-6 py-3 bg-[#d9541e] hover:bg-[#b84314] text-white text-sm font-bold tracking-wide transition-colors shadow-xl"
          >
            GET STARTED
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="px-8 mt-16 md:mt-32 max-w-[1400px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-16 items-center">
          <div className="md:col-span-7">
            <h1 className="text-6xl md:text-[5.5rem] font-medium leading-[1.05] tracking-tight text-[#f3eee3] drop-shadow-sm">
              Map your cloud defenses with ease.
            </h1>
          </div>
          <div className="md:col-span-5 md:pl-8">
            <p className="text-lg md:text-xl text-gray-200 leading-relaxed font-normal">
              Whether you need to visualize attack paths, uncover hidden IAM risks, or secure your AWS infrastructure, you can use CloudMapper's automated scanning to get started instantly.
            </p>
          </div>
        </div>
      </main>

      {/* Features Section */}
      <section className="px-8 mt-32 max-w-[1400px] mx-auto">
        <div className="flex items-center gap-4 mb-10">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#f3eee3]">Features made for you</h2>
          <div className="flex items-center gap-2 bg-white/10 border border-white/15 px-4 py-2 rounded-full text-sm font-medium text-white backdrop-blur-md">
            <Sparkles size={16} className="text-[#d9541e]" />
            Powered by Graph AI
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* Card 1: Black Card with Orange Tag */}
          <div className="group cursor-pointer" onClick={handleCardClick}>
            <div className="bg-[#111111]/80 backdrop-blur-xl text-white rounded-2xl overflow-hidden aspect-[4/3.2] relative flex flex-col p-7 transition-all group-hover:scale-[1.02] group-hover:shadow-2xl border border-white/15 shadow-xl">
              <div className="flex justify-between items-center text-xs font-semibold tracking-widest uppercase mb-4">
                <span className="text-gray-300">Visualizer</span>
                <span className="bg-[#d9541e] text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-xs">
                  Explore
                </span>
              </div>

              <h3 className="text-2xl font-bold tracking-tight text-white mb-2">
                See the Unseen Threats
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed mb-6">
                Automated graph traversal maps multi-hop lateral movement paths across IAM, EC2, and sensitive datastores.
              </p>

              {/* Minimal Clean Path Preview */}
              <div className="mt-auto bg-white/5 border border-white/10 rounded-xl p-3 flex items-center justify-between text-xs text-gray-300">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#d9541e]">
                  <span className="w-2 h-2 rounded-full bg-[#d9541e] animate-pulse"></span>
                  Internet ➔ Ingress ➔ Crown Jewels
                </span>
                <span className="text-[10px] font-mono text-gray-400">GNN Engine</span>
              </div>
            </div>
          </div>

          {/* Card 2: Feature Card with the Exact Theme Gradient (#f3eee3, #111111, #d9541e) */}
          <div className="group cursor-pointer" onClick={handleCardClick}>
            <div className="bg-gradient-to-br from-[#f3eee3] via-[#111111] to-[#d9541e] text-white rounded-2xl overflow-hidden aspect-[4/3.2] relative flex flex-col p-7 transition-all group-hover:scale-[1.02] group-hover:shadow-2xl border border-white/30 shadow-2xl">
              <div className="flex justify-between items-center text-xs font-semibold tracking-widest uppercase mb-4">
                <span className="text-white/90">AI Drift Engine</span>
                <span className="text-white bg-black/50 border border-white/30 px-3 py-1 rounded-full font-mono text-[11px] font-bold">
                  Analyze
                </span>
              </div>

              <h3 className="text-2xl font-bold tracking-tight text-white mb-2 drop-shadow-sm">
                Contextual Insights That Drive Security
              </h3>
              <p className="text-xs text-gray-200 leading-relaxed mb-6">
                Unsupervised anomaly detection spots configuration drift and explains exact root causes via SHAP values.
              </p>

              {/* Minimal Clean AI Tag */}
              <div className="mt-auto bg-black/40 border border-white/20 rounded-xl p-3 flex items-center justify-between text-xs text-white backdrop-blur-sm">
                <span className="font-mono text-[11px] text-[#f3eee3]">
                  Isolation Forest + SHAP
                </span>
                <span className="text-[10px] font-mono bg-white/20 px-2 py-0.5 rounded text-white font-semibold">
                  Unsupervised
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Deep Black with Flame Tag */}
          <div className="group cursor-pointer" onClick={handleCardClick}>
            <div className="bg-[#111111]/80 backdrop-blur-xl text-white rounded-2xl overflow-hidden aspect-[4/3.2] relative flex flex-col p-7 transition-all group-hover:scale-[1.02] group-hover:shadow-2xl border border-white/15 shadow-xl">
              <div className="flex justify-between items-center text-xs font-semibold tracking-widest uppercase mb-4">
                <span className="text-gray-300 flex gap-2">
                  <span>IAM</span> <span>VPC</span> <span>S3</span> <span>RDS</span>
                </span>
                <span className="bg-[#d9541e] text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-xs">
                  Protect
                </span>
              </div>

              <h3 className="text-2xl font-bold tracking-tight text-white mb-2">
                Remediation. Delivered.
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed mb-6">
                Test security mitigations on in-memory graph models with zero blast radius and zero AWS downtime.
              </p>

              {/* Minimal Clean Simulation Tag */}
              <div className="mt-auto bg-white/5 border border-white/10 rounded-xl p-3 flex items-center justify-between text-xs text-gray-300">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#d9541e]">
                  <span className="w-2 h-2 rounded-full bg-[#d9541e]"></span>
                  What-If Simulation Verified
                </span>
                <span className="text-[10px] font-mono text-gray-400">Zero Downtime</span>
              </div>
            </div>
          </div>

        </div>
      </section>
    </div>
  );
};

export default LandingPage;