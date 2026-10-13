import React, { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { 
  ZoomInIcon, 
  ZoomOutIcon, 
  FitIcon, 
  RotateIcon, 
  SearchIcon, 
  CloseIcon,
  MaximizeIcon,
  MinimizeIcon,
  PlayScenarioIcon,
  StopIcon
} from './LinearIcons';
import type { GraphData } from '../types';

interface GraphCanvasProps {
  graphData: GraphData | null;
  highlightedNodeIds: string[];
  highlightedEdgeIds: string[];
  currentTenant?: string;
  onFactAdded?: () => void;
  onNodeSelect?: (nodeData: any) => void;
  isMaximized?: boolean;
  onToggleMaximize?: () => void;
  focusedNodeId?: string | null;
  isStreaming?: boolean;
}

// Linear.app color palette with #3F9C96 Primary Accent
const LABEL_COLORS: Record<string, string> = {
  Service: '#3F9C96',      // Teal Accent
  Person: '#8b5cf6',       // Linear Violet
  Team: '#4ea8de',         // Linear Sky
  Incident: '#f43f5e',     // Linear Rose (Urgent Outage)
  Procedure: '#10b981',    // Emerald (Resolved)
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
  currentTenant = 'acme',
  onFactAdded,
  onNodeSelect,
  isMaximized,
  onToggleMaximize,
  focusedNodeId,
  isStreaming = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [layoutName, setLayoutName] = useState<'cose' | 'concentric' | 'circle'>('cose');
  
  // Topology Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>('All');
  
  // Add Fact to Node state
  const [isAddingFact, setIsAddingFact] = useState(false);
  const [factText, setFactText] = useState('');
  const [factSaving, setFactSaving] = useState(false);
  const [factSuccess, setFactSuccess] = useState(false);

  // Live Swarm Traversal & Replay Animation State
  const prevHighlightedNodeIdsRef = useRef<string[]>([]);
  const [activeNodeName, setActiveNodeName] = useState<string | null>(null);
  const [activeNodeLabel, setActiveNodeLabel] = useState<string | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayStep, setReplayStep] = useState<number>(0);
  const replayTimeoutRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Handle focusedNodeId from Command Palette (⌘K)
  useEffect(() => {
    if (!cyRef.current || !focusedNodeId) return;
    const cy = cyRef.current;
    const target = cy.getElementById(focusedNodeId);
    if (target.length > 0) {
      cy.elements().unselect();
      target.select();
      cy.animate({
        center: { eles: target },
        zoom: 1.4,
        duration: 400,
      });
      const nodeData = {
        id: target.data('id'),
        name: target.data('name'),
        label: target.data('label'),
        color: target.data('color'),
        properties: target.data('properties') || {},
      };
      setSelectedNode(nodeData);
      if (onNodeSelect) onNodeSelect(nodeData);
    }
  }, [focusedNodeId, onNodeSelect]);

  // Initialize Cytoscape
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
            'transition-property': 'background-color, border-color, border-width, width, height, opacity',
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
            'transition-property': 'opacity, width, line-color',
            'transition-duration': 200,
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
            'border-color': '#3F9C96',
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
            'line-color': '#3F9C96',
            'target-arrow-color': '#3F9C96',
            'opacity': 1,
            'z-index': 998,
          },
        },
        {
          selector: ':selected',
          style: {
            'border-color': '#3F9C96',
            'border-width': 3,
            'label': 'data(name)',
            'color': '#f7f8f8',
          },
        },
        {
          selector: '.dimmed',
          style: {
            'opacity': 0.12,
          },
        },
        {
          selector: '.focused',
          style: {
            'opacity': 1,
            'border-width': 2.5,
            'border-color': '#3F9C96',
            'z-index': 999,
          },
        },
        {
          selector: '.swarm-active',
          style: {
            'border-color': '#6ec4be',
            'border-width': 4.5,
            'border-opacity': 1,
            'background-color': '#3F9C96',
            'width': 36,
            'height': 36,
            'z-index': 1000,
            'label': 'data(name)',
            'color': '#ffffff',
            'font-size': '11px',
            'font-weight': 'bold',
          },
        },
        {
          selector: '.replay-active',
          style: {
            'border-color': '#6ec4be',
            'border-width': 5,
            'border-opacity': 1,
            'background-color': '#4ba8a2',
            'width': 38,
            'height': 38,
            'z-index': 1000,
            'label': 'data(name)',
            'color': '#ffffff',
            'font-size': '12px',
            'font-weight': 'bold',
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
      setIsAddingFact(false);
      setFactSuccess(false);
      setFactText('');
      if (onNodeSelect) onNodeSelect(data);
    });

    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        setSelectedNode(null);
        setIsAddingFact(false);
      }
    });

    // Double-tap canvas to reset & fit view
    cy.on('dbltap', (evt) => {
      if (evt.target === cy) {
        cy.fit(undefined, 40);
        cy.center();
      }
    });

    // Automatically fit & center on initial layout
    cy.one('layoutstop', () => {
      cy.fit(undefined, 40);
      cy.center();
    });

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

  // Topology Search & Entity Category Filtering
  useEffect(() => {
    if (!cyRef.current) return;
    const cy = cyRef.current;
    const q = searchQuery.trim().toLowerCase();
    const filter = selectedFilter;

    cy.batch(() => {
      if (!q && filter === 'All') {
        cy.elements().removeClass('dimmed').removeClass('focused');
        return;
      }

      // Filter matching nodes by search text and/or category chip
      const matchedNodes = cy.nodes().filter((node) => {
        const name = (node.data('name') || '').toLowerCase();
        const id = (node.data('id') || '').toLowerCase();
        const label = node.data('label') || '';

        const matchesQuery = !q || name.includes(q) || id.includes(q) || label.toLowerCase().includes(q);
        const matchesCategory = filter === 'All' || label === filter;

        return matchesQuery && matchesCategory;
      });

      if (matchedNodes.length > 0) {
        const neighborhood = matchedNodes.neighborhood().add(matchedNodes);
        cy.elements().addClass('dimmed').removeClass('focused');
        neighborhood.removeClass('dimmed').addClass('focused');
        if (q) {
          cy.animate({
            center: { eles: matchedNodes },
            duration: 300,
          });
        }
      } else {
        cy.elements().addClass('dimmed').removeClass('focused');
      }
    });
  }, [searchQuery, selectedFilter]);

  // Cleanup replay timers on unmount
  useEffect(() => {
    return () => {
      replayTimeoutRef.current.forEach(clearTimeout);
    };
  }, []);

  // Agent path highlighting with Live Swarm Radar Pulse & Smooth Camera Glide
  useEffect(() => {
    if (!cyRef.current) return;
    const cy = cyRef.current;

    // Detect newly added nodes for pulse wave animation
    const prevNodes = prevHighlightedNodeIdsRef.current;
    const newNodes = highlightedNodeIds.filter((id) => !prevNodes.includes(id));
    prevHighlightedNodeIdsRef.current = highlightedNodeIds;

    cy.batch(() => {
      cy.elements().removeClass('highlighted-node').removeClass('highlighted-edge').removeClass('swarm-active');

      highlightedNodeIds.forEach((id) => {
        const el = cy.getElementById(id);
        if (el.length > 0) el.addClass('highlighted-node');
      });

      highlightedEdgeIds.forEach((id) => {
        const el = cy.getElementById(id);
        if (el.length > 0) el.addClass('highlighted-edge');
      });

      // Highlight the active node being visited by swarm
      if (highlightedNodeIds.length > 0) {
        const activeId = highlightedNodeIds[highlightedNodeIds.length - 1];
        const activeNode = cy.getElementById(activeId);
        if (activeNode.length > 0) {
          activeNode.addClass('swarm-active');
          setActiveNodeName(activeNode.data('name') || activeId);
          setActiveNodeLabel(activeNode.data('label') || 'Entity');
        }
      } else {
        setActiveNodeName(null);
        setActiveNodeLabel(null);
      }
    });

    // Programmatic animation on newly visited nodes: expanding radar pulse
    if (newNodes.length > 0) {
      newNodes.forEach((nodeId) => {
        const node = cy.getElementById(nodeId);
        if (node.length > 0) {
          try {
            (node as any).animation({
              style: {
                width: 44,
                height: 44,
                'border-width': 6,
                'border-color': '#6ec4be',
              },
              duration: 260,
              easing: 'ease-out',
            }).play().promise().then(() => {
              if (!cy.destroyed()) {
                (node as any).animation({
                  style: {
                    width: 32,
                    height: 32,
                    'border-width': 3.5,
                    'border-color': '#3F9C96',
                  },
                  duration: 320,
                  easing: 'ease-in-out',
                }).play();
              }
            });
          } catch (e) {
            // graceful fallback if cy busy
          }
        }
      });

      // Animate active edge flow
      if (highlightedEdgeIds.length > 0) {
        const latestEdgeId = highlightedEdgeIds[highlightedEdgeIds.length - 1];
        const edge = cy.getElementById(latestEdgeId);
        if (edge.length > 0) {
          try {
            (edge as any).animation({
              style: {
                width: 5.5,
                'line-color': '#6ec4be',
                'target-arrow-color': '#6ec4be',
              },
              duration: 220,
              easing: 'ease-out',
            }).play().promise().then(() => {
              if (!cy.destroyed()) {
                (edge as any).animation({
                  style: {
                    width: 3.5,
                    'line-color': '#3F9C96',
                    'target-arrow-color': '#3F9C96',
                  },
                  duration: 280,
                  easing: 'ease-in-out',
                }).play();
              }
            });
          } catch (e) {}
        }
      }

      // Smooth camera pan to track the latest node
      const latestId = highlightedNodeIds[highlightedNodeIds.length - 1];
      const targetNode = cy.getElementById(latestId);
      if (targetNode.length > 0) {
        cy.animate({
          center: { eles: targetNode },
          duration: 400,
          easing: 'ease-out-cubic',
        });
      }
    }
  }, [highlightedNodeIds, highlightedEdgeIds]);

  // Interactive Replay Path Handler
  const handleReplayTraversal = () => {
    if (!cyRef.current || highlightedNodeIds.length === 0 || isReplaying) return;
    const cy = cyRef.current;

    replayTimeoutRef.current.forEach(clearTimeout);
    replayTimeoutRef.current = [];

    setIsReplaying(true);
    setReplayStep(0);

    // Clear highlights to start from hop 1
    cy.elements().removeClass('highlighted-node').removeClass('highlighted-edge').removeClass('swarm-active').removeClass('replay-active');

    const totalSteps = highlightedNodeIds.length;
    const stepDuration = 800; // 800ms gives observable cadence

    highlightedNodeIds.forEach((nodeId, idx) => {
      const timer = setTimeout(() => {
        if (cy.destroyed()) return;
        setReplayStep(idx + 1);

        const node = cy.getElementById(nodeId);
        if (node.length > 0) {
          node.addClass('highlighted-node').addClass('replay-active');
          setActiveNodeName(node.data('name') || nodeId);
          setActiveNodeLabel(node.data('label') || 'Entity');

          (node as any).animation({
            style: {
              width: 46,
              height: 46,
              'border-width': 6,
              'border-color': '#6ec4be',
            },
            duration: 280,
            easing: 'ease-out',
          }).play().promise().then(() => {
            if (!cy.destroyed()) {
              (node as any).animation({
                style: {
                  width: 32,
                  height: 32,
                  'border-width': 3.5,
                  'border-color': '#3F9C96',
                },
                duration: 350,
                easing: 'ease-in-out',
              }).play();
            }
          });

          cy.animate({
            center: { eles: node },
            duration: 450,
            easing: 'ease-out-cubic',
          });
        }

        // Connect edges up to this hop
        if (idx > 0) {
          const prevId = highlightedNodeIds[idx - 1];
          const edge = cy.edges().filter((e) => {
            const s = e.data('source');
            const t = e.data('target');
            return (s === prevId && t === nodeId) || (s === nodeId && t === prevId);
          });
          if (edge.length > 0) {
            edge.addClass('highlighted-edge');
            (edge as any).animation({
              style: {
                width: 5.5,
                'line-color': '#6ec4be',
              },
              duration: 220,
            }).play().promise().then(() => {
              if (!cy.destroyed()) {
                (edge as any).animation({
                  style: {
                    width: 3.5,
                    'line-color': '#3F9C96',
                  },
                  duration: 250,
                }).play();
              }
            });
          }
        }

        // Clean up previous replay active
        if (idx > 0) {
          const prevNode = cy.getElementById(highlightedNodeIds[idx - 1]);
          if (prevNode.length > 0) {
            prevNode.removeClass('replay-active');
          }
        }

        // End of replay sequence
        if (idx === totalSteps - 1) {
          const endTimer = setTimeout(() => {
            setIsReplaying(false);
            highlightedEdgeIds.forEach((eid) => cy.getElementById(eid).addClass('highlighted-edge'));
            cy.elements().removeClass('replay-active');
            if (node.length > 0) node.addClass('swarm-active');
          }, 900);
          replayTimeoutRef.current.push(endTimer);
        }
      }, idx * stepDuration);

      replayTimeoutRef.current.push(timer);
    });
  };

  // Stop Replay Handler
  const handleStopReplay = () => {
    replayTimeoutRef.current.forEach(clearTimeout);
    replayTimeoutRef.current = [];
    setIsReplaying(false);

    if (!cyRef.current) return;
    const cy = cyRef.current;

    // Restore full traversal state on the graph
    cy.elements().removeClass('replay-active');
    highlightedNodeIds.forEach((id) => {
      const el = cy.getElementById(id);
      if (el.length > 0) el.addClass('highlighted-node');
    });
    highlightedEdgeIds.forEach((id) => {
      const el = cy.getElementById(id);
      if (el.length > 0) el.addClass('highlighted-edge');
    });

    if (highlightedNodeIds.length > 0) {
      const activeId = highlightedNodeIds[highlightedNodeIds.length - 1];
      const activeNode = cy.getElementById(activeId);
      if (activeNode.length > 0) {
        activeNode.addClass('swarm-active');
        setActiveNodeName(activeNode.data('name') || activeId);
        setActiveNodeLabel(activeNode.data('label') || 'Entity');
      }
    }
  };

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
    setSearchQuery('');
    cyRef.current.elements().removeClass('dimmed').removeClass('focused');
    cyRef.current.fit(undefined, 40);
    cyRef.current.center();
  };

  const handleResetLayout = () => {
    if (!cyRef.current) return;
    const cy = cyRef.current;
    setSearchQuery('');
    cy.elements().removeClass('dimmed').removeClass('focused');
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

  const handleSaveFact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factText.trim() || !selectedNode) return;
    setFactSaving(true);
    try {
      const res = await fetch(`/api/memory/${currentTenant}/facts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity_name: selectedNode.name,
          statement: factText.trim(),
          confidence: 0.98,
          author: 'SRE On-Call Lead',
        }),
      });
      if (res.ok) {
        setFactSuccess(true);
        setFactText('');
        if (onFactAdded) onFactAdded();
        setTimeout(() => setIsAddingFact(false), 1500);
      }
    } catch (err) {
      console.error('Failed to save fact:', err);
    } finally {
      setFactSaving(false);
    }
  };

  return (
    <div className="relative w-full h-full linear-surface rounded-xl overflow-hidden flex flex-col bg-[#090a0d]">
      {/* Top Canvas Bar (Linear Toolbar with Search & Layouts) */}
      <div className="flex flex-wrap items-center justify-between px-3.5 py-2 bg-[#101114]/90 border-b border-white/[0.06] z-10 backdrop-blur-md gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#3F9C96]" />
            <span className="text-xs font-semibold text-[#f7f8f8]">
              Topology Graph
            </span>
          </div>
          <span className="text-[10px] font-mono text-[#8a8f98] bg-white/[0.04] px-1.5 py-0.5 rounded border border-white/[0.06]">
            {graphData?.stats.total_nodes ?? 0}n / {graphData?.stats.total_edges ?? 0}e
          </span>
        </div>

        {/* Center: Search & Filter (⌘K) */}
        <div className="relative flex items-center min-w-[200px] sm:min-w-[260px]">
          <SearchIcon size={12} className="text-[#8a8f98] absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Filter service topology (e.g. stripe, payment)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#08090a] border border-white/[0.08] hover:border-white/[0.14] rounded-lg pl-7 pr-7 py-1 text-xs text-[#f7f8f8] placeholder-[#62666d] focus:outline-none focus:border-[#3F9C96] transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 p-0.5 text-[#8a8f98] hover:text-white cursor-pointer"
            >
              <CloseIcon size={10} />
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          {/* Segmented Layout Switcher */}
          <div className="flex items-center bg-[#08090a] rounded-lg p-0.5 border border-white/[0.06]">
            {(['cose', 'concentric', 'circle'] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLayoutName(l)}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md capitalize transition-all cursor-pointer ${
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
              title="Fit & Center Screen"
            >
              <FitIcon size={13} />
            </button>
            <button
              onClick={handleResetLayout}
              className="p-1 rounded-md text-[#8a8f98] hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
              title="Re-layout Graph"
            >
              <RotateIcon size={13} />
            </button>
            {highlightedNodeIds.length > 0 && !isStreaming && (
              isReplaying ? (
                <button
                  onClick={handleStopReplay}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition cursor-pointer ml-1"
                  title="Stop path replay"
                >
                  <StopIcon size={10} />
                  <span>Stop Replay</span>
                </button>
              ) : (
                <button
                  onClick={handleReplayTraversal}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium text-[#3F9C96] bg-[#3F9C96]/10 hover:bg-[#3F9C96]/20 border border-[#3F9C96]/25 transition cursor-pointer ml-1"
                  title="Replay graph traversal animation"
                >
                  <PlayScenarioIcon size={11} />
                  <span>Replay Path</span>
                </button>
              )
            )}
            {onToggleMaximize && (
              <button
                onClick={onToggleMaximize}
                className="p-1 rounded-md text-[#8a8f98] hover:text-[#3F9C96] hover:bg-white/[0.06] transition cursor-pointer ml-0.5 border-l border-white/[0.08] pl-1.5"
                title={isMaximized ? "Exit Maximize (⛶)" : "Maximize Graph View (⛶)"}
              >
                {isMaximized ? <MinimizeIcon size={13} /> : <MaximizeIcon size={13} />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sub-bar: Entity Category Filter Chips */}
      <div className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0b0c0f]/90 border-b border-white/[0.04] text-[11px] overflow-x-auto z-10">
        <span className="text-[#62666d] font-mono text-[10px] uppercase tracking-wider mr-1 shrink-0">Filter:</span>
        {[
          { label: 'All', color: '#8a8f98' },
          { label: 'Service', color: '#3F9C96' },
          { label: 'Incident', color: '#f43f5e' },
          { label: 'Procedure', color: '#10b981' },
          { label: 'Team', color: '#4ea8de' },
          { label: 'Person', color: '#8b5cf6' },
        ].map((cat) => {
          const isSelected = selectedFilter === cat.label;
          return (
            <button
              key={cat.label}
              onClick={() => setSelectedFilter(cat.label)}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md font-medium text-[11px] transition-all cursor-pointer shrink-0 ${
                isSelected
                  ? 'bg-white/[0.1] text-white shadow-sm font-semibold'
                  : 'text-[#8a8f98] hover:text-[#d0d6e0] hover:bg-white/[0.03]'
              }`}
            >
              {cat.label !== 'All' && (
                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
              )}
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Cytoscape Canvas */}
      <div ref={containerRef} className="flex-1 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Floating Swarm Traversal HUD Overlay */}
      {(isStreaming || isReplaying || highlightedNodeIds.length > 0) && (
        <div className="absolute bottom-11 left-3.5 z-20 flex items-center gap-2.5 bg-[#0d0e12]/92 backdrop-blur-md border border-white/[0.08] shadow-2xl rounded-lg px-3 py-1.5 text-xs animate-in fade-in slide-in-from-bottom-2 duration-200">
          {/* Animated Status Indicator */}
          <div className="relative flex items-center justify-center w-3 h-3">
            {(isStreaming || isReplaying) ? (
              <>
                <span className="absolute inline-flex h-full w-full rounded-full bg-[#3F9C96] opacity-75 animate-ping" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#3F9C96]" />
              </>
            ) : (
              <span className="inline-flex rounded-full h-2 w-2 bg-[#3F9C96]" />
            )}
          </div>

          {/* Traversal Details */}
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8a8f98]">
              {isReplaying 
                ? `Replaying (${replayStep}/${highlightedNodeIds.length})` 
                : isStreaming 
                  ? 'Swarm Traversing Graph' 
                  : 'Path Traversed'}
            </span>

            {activeNodeName && (
              <>
                <span className="text-white/[0.2]">•</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-white truncate max-w-[140px] text-[11px]" title={activeNodeName}>
                    {activeNodeName}
                  </span>
                  {activeNodeLabel && (
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white/[0.06] border border-white/[0.08] text-[#3F9C96]">
                      {activeNodeLabel}
                    </span>
                  )}
                </div>
              </>
            )}

            <span className="text-white/[0.2]">•</span>
            <span className="font-mono text-[10px] text-[#62666d]">
              {highlightedNodeIds.length} nodes · {highlightedEdgeIds.length} hops
            </span>
          </div>

          {/* Replay Actions */}
          {!isStreaming && (
            <div className="flex items-center gap-1 ml-1 pl-2 border-l border-white/[0.08]">
              {isReplaying ? (
                <button
                  onClick={handleStopReplay}
                  className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                  title="Stop path replay"
                >
                  <StopIcon size={9} />
                  <span>Stop Replay</span>
                </button>
              ) : (
                <button
                  onClick={handleReplayTraversal}
                  className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium text-[#3F9C96] hover:bg-[#3F9C96]/15 hover:text-white transition cursor-pointer"
                  title="Replay graph traversal animation"
                >
                  <PlayScenarioIcon size={10} />
                  <span>Replay Path</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Selected Node Drawer with "Add Fact" Knowledge Editing */}
      {selectedNode && (
        <div className="absolute top-20 right-4 max-w-sm w-80 linear-surface-elevated rounded-xl p-3.5 space-y-2.5 z-20 text-xs shadow-2xl animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: selectedNode.color }}
              />
              <span className="font-semibold text-white truncate max-w-[170px]" title={selectedNode.name}>
                {selectedNode.name}
              </span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[#8a8f98]">
              {selectedNode.label}
            </span>
          </div>

          {/* Properties list */}
          <div className="space-y-1 font-mono text-[11px] text-[#8a8f98] max-h-36 overflow-y-auto">
            {Object.entries(selectedNode.properties || {}).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2 py-0.5 border-b border-white/[0.04]">
                <span className="text-[#62666d]">{k}:</span>
                <span className="text-[#d0d6e0] truncate max-w-[150px]" title={String(v)}>
                  {String(v)}
                </span>
              </div>
            ))}
          </div>

          {/* Add Operational Fact Form (Teaching the Graph) */}
          <div className="pt-2 border-t border-white/[0.06]">
            {!isAddingFact ? (
              <button
                onClick={() => setIsAddingFact(true)}
                className="w-full py-1 text-center text-[11px] font-medium text-[#3F9C96] bg-[#3F9C96]/10 hover:bg-[#3F9C96]/15 rounded-md border border-[#3F9C96]/20 transition cursor-pointer"
              >
                + Add Operational Note / Fact
              </button>
            ) : (
              <form onSubmit={handleSaveFact} className="space-y-2 animate-in fade-in">
                <div className="text-[10px] text-[#8a8f98] font-mono">
                  Teach graph about <strong className="text-white">{selectedNode.name}</strong>:
                </div>
                <input
                  type="text"
                  placeholder="e.g. rate limit set to 120/s via worker-02"
                  value={factText}
                  onChange={(e) => setFactText(e.target.value)}
                  disabled={factSaving}
                  className="w-full bg-[#08090a] border border-white/[0.1] rounded px-2 py-1 text-[11px] text-white focus:outline-none focus:border-[#3F9C96]"
                />
                <div className="flex gap-1.5 justify-end">
                  <button
                    type="button"
                    onClick={() => setIsAddingFact(false)}
                    className="px-2 py-0.5 text-[10px] linear-btn-secondary rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!factText.trim() || factSaving}
                    className="px-2.5 py-0.5 text-[10px] font-semibold linear-btn-primary rounded cursor-pointer disabled:opacity-40"
                  >
                    {factSaving ? 'Saving...' : factSuccess ? 'Saved!' : 'Save to Graph'}
                  </button>
                </div>
                {factSuccess && (
                  <p className="text-[10px] text-[#3F9C96] font-mono">
                    Fact saved directly to FalkorDB keyspace!
                  </p>
                )}
              </form>
            )}
          </div>

          <button
            onClick={() => setSelectedNode(null)}
            className="w-full py-1 text-center text-[10px] text-[#8a8f98] hover:text-white linear-btn-secondary rounded-md cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Bottom Legend Bar */}
      <div className="px-3.5 py-1.5 bg-[#101114]/90 border-t border-white/[0.06] flex flex-wrap items-center gap-3 text-[11px] text-[#8a8f98] z-10 backdrop-blur-md">
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#62666d]">Legend:</span>
        <div className="flex flex-wrap items-center gap-3">
          {Object.entries(LABEL_COLORS).slice(0, 7).map(([label, color]) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-[#8a8f98] text-[11px]">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
