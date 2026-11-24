import React, { useEffect } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AttackAlertToast = ({ alert, onClose }) => {
  const navigate = useNavigate();

  // Auto-dismiss after 8 seconds
  useEffect(() => {
    if (alert) {
      const timer = setTimeout(() => {
        onClose();
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [alert, onClose]);

  if (!alert) return null;

  const handleInvestigate = () => {
    onClose();
    navigate('/dashboard/attack-paths');
  };

  return (
    <div className="fixed top-20 right-6 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="bg-zinc-950/95 border border-red-500/50 backdrop-blur-xl p-3.5 rounded-xl shadow-[0_10px_35px_rgba(239,68,68,0.25)] flex items-center gap-3.5 max-w-sm">
        
        {/* Pulsing indicator */}
        <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0"></div>

        {/* Content - Essential info only */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs font-bold text-white">Attack Detected</span>
            <span className="font-mono text-[10px] font-bold text-red-300 bg-red-500/20 px-1.5 py-0.2 rounded border border-red-500/30 uppercase">
              High
            </span>
          </div>
          <p className="font-mono text-xs text-gray-300 truncate">
            Internet ➔ EC2 ➔ S3-Customer-Data
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleInvestigate}
            className="bg-red-600 hover:bg-red-500 text-white text-xs font-semibold px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1"
          >
            View <ArrowRight size={11} />
          </button>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
            title="Close"
          >
            <X size={14} />
          </button>
        </div>

      </div>
    </div>
  );
};

export default AttackAlertToast;
