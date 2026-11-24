import React, { useRef, useEffect, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { forceCollide } from 'd3-force-3d';
import { Maximize2, Play, RotateCcw, CheckCircle2, Shield, RefreshCw } from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

const AttackPath = () => {
  const fgRef = useRef();
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const containerRef = useRef();
  const userId = Number(localStorage.getItem('user_id') || 1);

  // Graph state
  const [baselineGraph, setBaselineGraph] = useState({ nodes: [], links: [] });
  const [activeGraph, setActiveGraph] = useState({ nodes: [], links: [] });
  const [isSimulated, setIsSimulated] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const [findingsOptions, setFindingsOptions] = useState([]);
  const [selectedFinding, setSelectedFinding] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (containerRef.current) {
      setDimensions({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight
      });
    }

    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight
        });
      }
    };

    window.addEventListener('resize', handleResize);
    loadGraphAndFindings();

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (fgRef.current && activeGraph.nodes.length > 0) {
      // Strongly repel nodes, enforce collision boundaries, and lengthen link distances to prevent clustering
      fgRef.current.d3Force('charge')?.strength(-1500);
      fgRef.current.d3Force('link')?.distance(220);
      fgRef.current.d3Force('collide', forceCollide().radius(node => {
        const textLen = (node.label || node.id || '').length;
        return Math.max(75, textLen * 5.2);
      }).iterations(3));
      fgRef.current.d3ReheatSimulation();
    }
  }, [activeGraph]);

  const loadGraphAndFindings = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch real graph
      const graphRes = await fetch(`${API_BASE}/scan/graph?user_id=${userId}`);
      if (graphRes.ok) {
        const gData = await graphRes.json();
        // Group nodes by architectural tier to prevent overlapping
        const tiers = { 1: [], 2: [], 3: [], 4: [], 5: [] };

        const rawNodes = (gData.nodes || []).map(n => {
          const t = n.data?.type || '';
          const isSens = n.data?.is_sensitive || false;
          const idLower = n.id.toLowerCase();
          const nameLower = (n.data?.name || '').toLowerCase();
          
          let tier = 2; // Ingress Security Groups default
          let group = 2;

          if (t === 'EXTERNAL' || n.id === 'Internet') {
            tier = 1;
            group = 1;
          } else if (t === 'SECURITY_GROUP') {
            // Separate Ingress/Web SGs from Database/Internal SGs so they don't share the same horizontal row
            if (idLower.includes('db') || nameLower.includes('db') || idLower.includes('internal') || nameLower.includes('internal')) {
              tier = 3; // Internal/Database Security Groups (e.g. cam-lab-db-sg)
              group = 2;
            } else if (idLower.includes('default') || nameLower.includes('default')) {
              tier = 2; // Default SGs on outer sides
              group = 2;
            } else {
              tier = 2; // Web/Ingress Security Groups (e.g. cam-lab-web-sg)
              group = 2;
            }
          } else if (t === 'EC2_INSTANCE' || n.id.startsWith('i-')) {
            tier = 3;
            group = 2;
          } else if (t === 'IAM_ROLE' || n.id.includes('Role')) {
            tier = 4;
            group = 3;
          } else if (t === 'S3_BUCKET' || idLower.includes('s3') || idLower.includes('assets') || idLower.includes('backup')) {
            tier = 5;
            group = isSens ? 4 : 2;
          } else if (t === 'RDS_INSTANCE' || idLower.includes('db') || idLower.includes('rds')) {
            tier = 5;
            group = isSens ? 4 : 2;
          }

          // Distinguish duplicate labels (like "default" SGs) by prefixing their resource ID
          let displayLabel = n.data?.name || n.id;
          if (displayLabel.toLowerCase() === 'default') {
            displayLabel = n.id.startsWith('sg-') ? `default (${n.id.slice(0, 10)})` : `default (${n.id})`;
          }

          return {
            id: n.id,
            label: displayLabel,
            group,
            tier,
            data: n.data,
            safe: false
          };
        });

        // Group into tiers for clean vertical spreading
        rawNodes.forEach(node => {
          tiers[node.tier] = tiers[node.tier] || [];
          tiers[node.tier].push(node);
        });

        // Assign spacious initial coordinates to completely prevent center crowding
        const tierYSpacing = 220; // vertical separation between tiers
        const positionedNodes = [];

        Object.keys(tiers).forEach(tierKey => {
          const tierList = tiers[tierKey];
          const count = tierList.length;
          // Generous horizontal spacing per node (at least 280px)
          const nodeXSpacing = 300;
          const startX = -((count - 1) * nodeXSpacing) / 2;
          const currentY = (parseInt(tierKey, 10) - 3) * tierYSpacing;

          tierList.forEach((node, idx) => {
            node.x = startX + idx * nodeXSpacing;
            // Alternating staggered Y offset to prevent horizontal collision
            node.y = currentY + (idx % 2 === 0 ? -35 : 35);
            positionedNodes.push(node);
          });
        });

        const rawLinks = (gData.edges || []).map(e => ({
          source: e.source,
          target: e.target,
          label: e.label || (e.data?.port ? `Port ${e.data.port}` : (e.data?.permission || 'ACCESS'))
        }));

        setBaselineGraph({ nodes: positionedNodes, links: rawLinks });
        setActiveGraph({ nodes: [...positionedNodes], links: [...rawLinks] });
      }

      // 2. Fetch real findings for simulator dropdown
      const findingsRes = await fetch(`${API_BASE}/findings/?user_id=${userId}`);
      if (findingsRes.ok) {
        const fData = await findingsRes.json();
        const options = (fData.unified_findings || []).map(f => ({
          id: f.id,
          title: f.title,
          targetResource: f.resource,
          remediation: f.remediation
        }));
        setFindingsOptions(options);
        if (options.length > 0) setSelectedFinding(options[0].id);
      }
    } catch (err) {
      console.warn("Could not load graph data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSimulate = async () => {
    if (!selectedFinding) return;

    try {
      const res = await fetch(`${API_BASE}/simulate/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          user_id: userId,
          finding_id: selectedFinding
        })
      });

      if (res.ok) {
        const simData = await res.json();
        setSimulationResult(simData);
        setIsSimulated(true);

        const currentFinding = findingsOptions.find(f => f.id === selectedFinding);
        const targetRes = currentFinding?.targetResource || '';

        // Safely update graph: remove broken links and highlight secured node
        const updatedLinks = baselineGraph.links.filter(l => {
          const s = typeof l.source === 'object' ? l.source.id : l.source;
          const t = typeof l.target === 'object' ? l.target.id : l.target;
          return s !== targetRes && t !== targetRes;
        });

        const updatedNodes = baselineGraph.nodes.map(n => {
          if (n.id === targetRes) {
            return { ...n, safe: true, group: 5 }; // Secured target (green)
          }
          return n;
        });

        setActiveGraph({ nodes: updatedNodes, links: updatedLinks });
      }
    } catch (err) {
      console.error("Simulation error:", err);
    }
  };

  const handleReset = () => {
    setIsSimulated(false);
    setSimulationResult(null);
    setActiveGraph({ ...baselineGraph });
  };

  return (
    <div className="space-y-4 h-[calc(100vh-110px)] flex flex-col text-white font-sans">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-2 border-b border-white/10 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-[#f3eee3]">Attack Paths & What-If Simulator</h1>
          <p className="text-xs text-gray-300">Interactive graph traversal from Internet ingress to target crown jewels.</p>
        </div>

        <div className="flex items-center gap-2">
          {isSimulated && (
            <button 
              onClick={handleReset}
              className="flex items-center gap-1.5 border border-white/20 bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
          <button 
            onClick={() => fgRef.current?.zoomToFit(400, 85)}
            className="flex items-center gap-1.5 border border-white/15 bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <Maximize2 size={13} className="text-gray-300" /> Zoom to Fit
          </button>
          <button 
            onClick={loadGraphAndFindings}
            className="border border-white/15 bg-white/10 hover:bg-white/20 text-white p-2 rounded-xl cursor-pointer shadow-xs transition-colors"
            title="Reload live graph"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Simulator Control Bar */}
      <div className="bg-[#111111]/80 backdrop-blur-md border border-white/15 p-3 rounded-2xl flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-xl">
        <div className="flex items-center gap-2.5">
          <label className="text-xs font-semibold text-gray-300">Select Finding to Remediate:</label>
          <select 
            value={selectedFinding}
            onChange={(e) => {
              setSelectedFinding(e.target.value);
              setIsSimulated(false);
            }}
            className="bg-black/70 border border-white/20 text-white text-xs px-3 py-1.5 rounded-xl outline-none cursor-pointer font-mono max-w-sm truncate focus:border-[#d9541e]"
          >
            {findingsOptions.map(opt => (
              <option key={opt.id} value={opt.id} className="bg-zinc-900 text-white">{opt.title}</option>
            ))}
          </select>
        </div>

        <button
          onClick={handleSimulate}
          disabled={isSimulated}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md ${
            isSimulated
              ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-500/30 cursor-not-allowed'
              : 'bg-gradient-to-r from-[#d9541e] to-[#f3eee3] hover:opacity-90 text-black active:scale-95'
          }`}
        >
          <Play size={12} /> Apply In-Memory Fix
        </button>
      </div>

      {/* Outcome Banner */}
      {isSimulated && simulationResult ? (
        <div className="bg-emerald-950/40 border border-emerald-500/40 p-3 rounded-2xl flex items-center justify-between gap-4 shrink-0 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            <span className="text-xs font-semibold text-emerald-200">
              {simulationResult.summary_message}
            </span>
          </div>
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs px-2.5 py-0.5 rounded-full font-bold font-mono">
            {simulationResult.reduction_percentage}% Risk Reduced
          </span>
        </div>
      ) : (
        <div className="bg-[#111111]/70 backdrop-blur-md border border-white/10 px-4 py-2 rounded-xl text-xs text-gray-300 shrink-0 flex items-center justify-between shadow-xs">
          <span>Active Nodes: <strong className="text-[#f3eee3] font-mono">{activeGraph.nodes.length}</strong> • Attack Links: <strong className="text-[#f3eee3] font-mono">{activeGraph.links.length}</strong></span>
          <span className="text-[11px] text-gray-400 font-mono">In-memory simulation only • Zero AWS configuration changes</span>
        </div>
      )}

      {/* Graph Area */}
      <div 
        ref={containerRef} 
        className="flex-1 border border-white/15 bg-[#111111]/90 backdrop-blur-md rounded-2xl relative overflow-hidden shadow-2xl"
      >
        <ForceGraph2D
          ref={fgRef}
          width={dimensions.width}
          height={dimensions.height}
          graphData={activeGraph}
          nodeLabel="label"
          d3AlphaDecay={0.018}
          d3VelocityDecay={0.35}
          warmupTicks={120}
          cooldownTicks={180}
          nodeCanvasObject={(node, ctx, globalScale) => {
            const label = node.label || node.id;
            const fontSize = Math.max(8.5, 10 / globalScale);
            ctx.font = `600 ${fontSize}px 'JetBrains Mono', monospace`;
            
            // Color scheme with theme accents
            let fill = '#d9541e';
            if (node.group === 1) fill = '#f3eee3';        // Internet (cream)
            else if (node.group === 3) fill = '#a855f7';   // IAM Role (purple)
            else if (node.group === 4) fill = '#ef4444';   // Sensitive Target (red)
            else if (node.safe) fill = '#10b981';          // Secured Target (green)

            // Node core circle
            ctx.beginPath();
            ctx.arc(node.x, node.y, 8, 0, 2 * Math.PI, false);
            ctx.fillStyle = fill;
            ctx.fill();

            // Border outline
            ctx.lineWidth = 2 / globalScale;
            ctx.strokeStyle = '#111111';
            ctx.stroke();

            // Clean pill badge for node label to prevent overlapping
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const textWidth = ctx.measureText(label).width;
            const padX = 5 / globalScale;
            const padY = 2.5 / globalScale;
            const bX = node.x - textWidth / 2 - padX;
            const bY = node.y + 11 / globalScale;
            const bW = textWidth + padX * 2;
            const bH = fontSize + padY * 2;

            ctx.fillStyle = 'rgba(17, 17, 17, 0.95)';
            ctx.fillRect(bX, bY, bW, bH);
            ctx.strokeStyle = fill;
            ctx.lineWidth = 1 / globalScale;
            ctx.strokeRect(bX, bY, bW, bH);

            ctx.fillStyle = '#f3eee3';
            ctx.fillText(label, node.x, bY + bH / 2);
          }}
          linkCanvasObjectMode={() => 'after'}
          linkCanvasObject={(link, ctx, globalScale) => {
            if (globalScale < 0.75) return;
            const start = link.source;
            const end = link.target;
            if (!start.x || !end.x) return;
            const textPos = {
              x: start.x + (end.x - start.x) * 0.5,
              y: start.y + (end.y - start.y) * 0.5
            };
            const fontSize = Math.max(8, 10 / globalScale);
            ctx.font = `500 ${fontSize}px 'JetBrains Mono', monospace`;
            ctx.fillStyle = 'rgba(243, 238, 227, 0.85)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(link.label || '', textPos.x, textPos.y - 4 / globalScale);
          }}
          linkColor={() => 'rgba(217, 84, 30, 0.45)'}
          linkWidth={1.5}
          linkDirectionalArrowLength={6}
          linkDirectionalArrowRelPos={1}
          linkDirectionalParticles={2}
          linkDirectionalParticleSpeed={0.005}
          linkDirectionalParticleWidth={2}
          onEngineStop={() => fgRef.current?.zoomToFit(400, 85)}
        />

        {/* Legend */}
        <div className="absolute bottom-3 left-3 bg-[#111111]/90 backdrop-blur-md p-3 rounded-xl border border-white/15 text-[11px] font-mono space-y-1.5 z-10 text-gray-200">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#f3eee3] inline-block"></span> Entry Point (Internet)
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#d9541e] inline-block"></span> Compute / Network
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block"></span> IAM Role
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block"></span> Exposed Target
          </div>
        </div>
      </div>

    </div>
  );
};

export default AttackPath;