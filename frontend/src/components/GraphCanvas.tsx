import React, { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { ZoomIn, ZoomOut, Maximize2, RefreshCw, Layers } from 'lucide-react';
import type { GraphData } from '../types';

interface GraphCanvasProps {
  graphData: GraphData | null;
  highlightedNodeIds: string[];
  highlightedEdgeIds: string[];
  onNodeSelect?: (nodeData: any) => void;
}

const LABEL_COLORS: Record<string, string> = {
  Service: '#06b6d4',      // Cyan
  Person: '#a855f7',       // Purple
  Team: '#6366f1',         // Indigo
  Incident: '#f43f5e',     // Rose / Red
  Procedure: '#10b981',    // Emerald
  Step: '#14b8a6',         // Teal
  Fact: '#eab308',         // Amber / Gold
  Episode: '#ec4899',      // Pink
  Decision: '#f97316',     // Orange
  Document: '#94a3b8',     // Slate
  Agent: '#8b5cf6',        // Violet
  Task: '#38bdf8',         // Sky Blue
};

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  graphData,
  highlightedNodeIds,
  highlightedEdgeIds,
  onNodeSelect,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [layoutName, setLayoutName] = useState<'cose' | 'concentric' | 'circle'>('cose');

  // Initialize and update Cytoscape
  useEffect(() => {
    if (!containerRef.current || !graphData) return;

    const elements: cytoscape.ElementDefinition[] = [];

    // Nodes
    graphData.nodes.forEach((n) => {
      const color = LABEL_COLORS[n.data.label] || '#94a3b8';
      elements.push({
        group: 'nodes',
        data: {
          id: n.data.id,
          name: n.data.name || n.data.id,
          label: n.data.label,
          color: color,
          properties: n.data.properties,
        },
      });
    });

    // Edges
    graphData.edges.forEach((e) => {
      elements.push({
        group: 'edges',
        data: {
          id: e.data.id,
          source: e.data.source,
          target: e.data.target,
          label: e.data.label,
        },
      });
    });

    const cy = cytoscape({
      container: containerRef.current,
      elements: elements,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': 'data(color)',
            'label': 'data(name)',
            'color': '#f8fafc',
            'font-size': '11px',
            'font-family': 'sans-serif',
            'text-valign': 'bottom',
            'text-margin-y': 5,
            'text-background-opacity': 0.8,
            'text-background-color': '#090d16',
            'text-background-padding': '2px',
            'text-background-shape': 'roundrectangle',
            'width': 28,
            'height': 28,
            'border-width': 1.5,
            'border-color': '#ffffff',
            'border-opacity': 0.3,
            'transition-property': 'background-color, border-color, border-width, width, height',
            'transition-duration': 300,
          },
        },
        {
          selector: 'edge',
          style: {
            'width': 1.5,
            'line-color': '#334155',
            'target-arrow-color': '#475569',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'arrow-scale': 0.8,
            'opacity': 0.6,
          },
        },
        {
          selector: '.highlighted-node',
          style: {
            'border-color': '#38bdf8',
            'border-width': 4,
            'width': 40,
            'height': 40,
            'border-opacity': 1,
            'z-index': 999,
          },
        },
        {
          selector: '.highlighted-edge',
          style: {
            'width': 3.5,
            'line-color': '#38bdf8',
            'target-arrow-color': '#38bdf8',
            'opacity': 1,
            'z-index': 998,
          },
        },
        {
          selector: ':selected',
          style: {
            'border-color': '#f59e0b',
            'border-width': 4,
            'border-opacity': 1,
          },
        },
      ],
      layout: {
        name: layoutName,
        animate: false,
        padding: 40,
      },
    });

    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      const data = node.data();
      setSelectedNode(data);
      if (onNodeSelect) onNodeSelect(data);
    });

    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        setSelectedNode(null);
      }
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [graphData, layoutName]);

  // Handle active agent path highlighting
  useEffect(() => {
    if (!cyRef.current) return;
    const cy = cyRef.current;

    cy.batch(() => {
      cy.elements().removeClass('highlighted-node').removeClass('highlighted-edge');

      highlightedNodeIds.forEach((id) => {
        cy.getElementById(id).addClass('highlighted-node');
      });

      highlightedEdgeIds.forEach((id) => {
        cy.getElementById(id).addClass('highlighted-edge');
      });
    });
  }, [highlightedNodeIds, highlightedEdgeIds]);

  const handleZoomIn = () => cyRef.current?.zoom(cyRef.current.zoom() * 1.25);
  const handleZoomOut = () => cyRef.current?.zoom(cyRef.current.zoom() * 0.8);
  const handleFit = () => cyRef.current?.fit();
  const handleResetLayout = () => {
    cyRef.current?.layout({ name: layoutName, animate: true }).run();
  };

  return (
    <div className="relative w-full h-full bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
      {/* Top Canvas Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800/80 z-10 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Live Topology Graph
            </span>
          </div>
          <span className="text-xs font-mono text-slate-500 bg-slate-800/80 px-2 py-0.5 rounded">
            {graphData?.stats.total_nodes ?? 0} Nodes / {graphData?.stats.total_edges ?? 0} Edges
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/50 mr-2">
            {(['cose', 'concentric', 'circle'] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLayoutName(l)}
                className={`px-2 py-1 text-xs font-medium rounded capitalize transition-colors ${
                  layoutName === l ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <button
            onClick={handleZoomIn}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleFit}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition"
            title="Fit to Screen"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetLayout}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition"
            title="Rearrange Nodes"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Cytoscape Canvas */}
      <div ref={containerRef} className="flex-1 w-full h-full relative cursor-grab active:cursor-grabbing" />

      {/* Selected Node Details Drawer */}
      {selectedNode && (
        <div className="absolute bottom-4 left-4 max-w-sm w-full bg-slate-900/95 border border-slate-700/80 rounded-xl p-3.5 shadow-2xl backdrop-blur-md z-20 animate-fade-in text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: LABEL_COLORS[selectedNode.label] || '#94a3b8' }}
              />
              <span className="font-semibold text-slate-200">{selectedNode.name}</span>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-800 text-slate-400">
              {selectedNode.label}
            </span>
          </div>

          <div className="space-y-1 text-slate-400 max-h-36 overflow-y-auto">
            {Object.entries(selectedNode.properties || {}).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2 py-0.5 border-b border-slate-800/40">
                <span className="text-slate-500 font-mono text-[11px]">{k}:</span>
                <span className="text-slate-300 font-mono text-[11px] truncate max-w-[180px]">
                  {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Legend Footer */}
      <div className="px-4 py-2 bg-slate-900/70 border-t border-slate-800/60 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
        <span className="font-semibold text-slate-300 flex items-center gap-1">
          <Layers className="w-3.5 h-3.5 text-cyan-400" /> Legend:
        </span>
        {Object.entries(LABEL_COLORS).slice(0, 7).map(([label, color]) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
