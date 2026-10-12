import React, { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { ZoomInIcon, ZoomOutIcon, FitIcon, RotateIcon } from './LinearIcons';
import type { GraphData } from '../types';

interface GraphCanvasProps {
  graphData: GraphData | null;
  highlightedNodeIds: string[];
  highlightedEdgeIds: string[];
  onNodeSelect?: (nodeData: any) => void;
}

// Linear.app color palette
const LABEL_COLORS: Record<string, string> = {
  Service: '#5e6ad2',      // Linear Indigo
  Person: '#8b5cf6',       // Linear Violet
  Team: '#4ea8de',         // Linear Sky
  Incident: '#f43f5e',     // Linear Rose (Urgent Outage)
  Procedure: '#10b981',    // Linear Emerald (Resolved)
  Step: '#14b8a6',         // Teal
  Fact: '#eab308',         // Amber (Knowledge)
  Episode: '#ec4899',      // Pink
  Decision: '#f97316',     // Orange
  Document: '#8a8f98',     // Muted Slate
  Agent: '#7c3aed',        // Violet
  Task: '#38bdf8',         // Sky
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
      const color = LABEL_COLORS[n.data.label] || '#8a8f98';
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
      minZoom: 0.35,
      maxZoom: 2.8,
      wheelSensitivity: 0.25,
      boxSelectionEnabled: false,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': 'data(color)',
            'width': 20,
            'height': 20,
            'border-width': 1.5,
            'border-color': 'rgba(255, 255, 255, 0.2)',
            'transition-property': 'background-color, border-color, border-width, width, height',
            'transition-duration': 200,
          },
        },
        {
          selector: 'node[label = "Service"], node[label = "Incident"], node[label = "Procedure"]',
          style: {
            'label': 'data(name)',
            'color': '#d0d6e0',
            'font-size': '10px',
            'font-family': 'Inter, sans-serif',
            'font-weight': 500,
            'text-valign': 'bottom',
            'text-margin-y': 4,
            'text-background-opacity': 0.85,
            'text-background-color': '#08090a',
            'text-background-padding': '2px',
            'text-background-shape': 'roundrectangle',
          },
        },
        {
          selector: 'edge',
          style: {
            'width': 1.2,
            'line-color': '#1c1e24',
            'target-arrow-color': '#2a2d36',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'arrow-scale': 0.7,
            'opacity': 0.6,
          },
        },
        {
          selector: '.highlighted-node',
          style: {
            'label': 'data(name)',
            'color': '#ffffff',
            'font-size': '11px',
            'font-weight': 'bold',
            'text-valign': 'top',
            'text-margin-y': -6,
            'border-color': '#5e6ad2',
            'border-width': 3.5,
            'width': 32,
            'height': 32,
            'border-opacity': 1,
            'z-index': 999,
            'text-background-color': '#101114',
            'text-background-opacity': 0.95,
          },
        },
        {
          selector: '.highlighted-edge',
          style: {
            'width': 3,
            'line-color': '#5e6ad2',
            'target-arrow-color': '#5e6ad2',
            'opacity': 1,
            'z-index': 998,
          },
        },
        {
          selector: ':selected',
          style: {
            'border-color': '#f59e0b',
            'border-width': 3,
            'label': 'data(name)',
            'color': '#fbbf24',
          },
        },
      ],
      layout: layoutName === 'cose' ? {
        name: 'cose',
        animate: false,
        padding: 50,
        nodeRepulsion: () => 850000,
        idealEdgeLength: () => 65,
        edgeElasticity: () => 100,
        nestingFactor: 1.2,
        gravity: 0.15,
        numIter: 1000,
      } : {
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

    // Double-tap/click canvas background to instantly reset and fit view
    cy.on('dbltap', (evt) => {
      if (evt.target === cy) {
        cy.fit(undefined, 40);
        cy.center();
      }
    });

    // Automatically fit and center on initial layout completion
    cy.one('layoutstop', () => {
      cy.fit(undefined, 40);
      cy.center();
    });

    // Fallback timer for layouts that don't trigger layoutstop
    setTimeout(() => {
      if (cy && !cy.destroyed()) {
        cy.fit(undefined, 40);
        cy.center();
      }
    }, 150);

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

  const handleZoomIn = () => {
    if (!cyRef.current) return;
    const cy = cyRef.current;
    const current = cy.zoom();
    const target = Math.min(current * 1.25, 2.8);
    cy.zoom({ level: target, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
  };

  const handleZoomOut = () => {
    if (!cyRef.current) return;
    const cy = cyRef.current;
    const current = cy.zoom();
    const target = Math.max(current * 0.8, 0.35);
    cy.zoom({ level: target, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
  };

  const handleFit = () => {
    if (!cyRef.current) return;
    cyRef.current.fit(undefined, 40);
    cyRef.current.center();
  };

  const handleResetLayout = () => {
    if (!cyRef.current) return;
    const cy = cyRef.current;
    const layout = cy.layout({
      name: layoutName,
      animate: true,
      animationDuration: 350,
      padding: 40,
      ...(layoutName === 'cose' ? {
        nodeRepulsion: () => 850000,
        idealEdgeLength: () => 65,
        edgeElasticity: () => 100,
        gravity: 0.15,
      } : {}),
    });
    layout.one('layoutstop', () => {
      cy.fit(undefined, 40);
      cy.center();
    });
    layout.run();
  };

  return (
    <div className="relative w-full h-full linear-surface rounded-xl overflow-hidden flex flex-col bg-[#090a0d]">
      {/* Top Canvas Bar (Linear Toolbar) */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#101114]/90 border-b border-white/[0.06] z-10 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#5e6ad2]" />
            <span className="text-xs font-medium text-[#f7f8f8]">
              Topology Graph
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#8a8f98] bg-white/[0.04] px-2 py-0.5 rounded border border-white/[0.06]">
            {graphData?.stats.total_nodes ?? 0} nodes / {graphData?.stats.total_edges ?? 0} edges
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          {/* Segmented Layout Switcher */}
          <div className="flex items-center bg-[#08090a] rounded-lg p-0.5 border border-white/[0.06] mr-2">
            {(['cose', 'concentric', 'circle'] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLayoutName(l)}
                className={`px-2 py-0.5 text-xs font-medium rounded-md capitalize transition-all cursor-pointer ${
                  layoutName === l ? 'bg-white/[0.1] text-white font-semibold' : 'text-[#8a8f98] hover:text-[#d0d6e0]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handleZoomIn}
              className="p-1 rounded-md text-[#8a8f98] hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
              title="Zoom In"
            >
              <ZoomInIcon size={13} />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-1 rounded-md text-[#8a8f98] hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOutIcon size={13} />
            </button>
            <button
              onClick={handleFit}
              className="p-1 rounded-md text-[#8a8f98] hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
              title="Fit to Screen"
            >
              <FitIcon size={13} />
            </button>
            <button
              onClick={handleResetLayout}
              className="p-1 rounded-md text-[#8a8f98] hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
              title="Re-layout"
            >
              <RotateIcon size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Cytoscape Canvas */}
      <div ref={containerRef} className="flex-1 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Selected Node Drawer */}
      {selectedNode && (
        <div className="absolute top-12 left-4 max-w-sm w-72 linear-surface-elevated rounded-xl p-3 space-y-2 z-20 text-xs shadow-2xl animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-1.5">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: selectedNode.color }}
              />
              <span className="font-semibold text-white">{selectedNode.name}</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[#8a8f98]">
              {selectedNode.label}
            </span>
          </div>

          <div className="space-y-1 font-mono text-[11px] text-[#8a8f98] max-h-40 overflow-y-auto">
            {Object.entries(selectedNode.properties || {}).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2 py-0.5 border-b border-white/[0.04]">
                <span className="text-[#62666d]">{k}:</span>
                <span className="text-[#d0d6e0] truncate max-w-[140px]" title={String(v)}>
                  {String(v)}
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={() => setSelectedNode(null)}
            className="w-full py-1 text-center text-[10px] text-[#8a8f98] hover:text-white linear-btn-secondary rounded-md"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Bottom Legend Bar (Linear Subtle Indicators) */}
      <div className="px-4 py-2 bg-[#101114]/90 border-t border-white/[0.06] flex flex-wrap items-center gap-3 text-[11px] text-[#8a8f98] z-10 backdrop-blur-md">
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#62666d]">Legend:</span>
        <div className="flex flex-wrap items-center gap-3">
          {Object.entries(LABEL_COLORS).slice(0, 7).map(([label, color]) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-[#8a8f98]">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
