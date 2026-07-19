import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  CheckCircle2, Clock, LogOut, AlertTriangle, Plus, Trash2, Save,
  CheckSquare, Square, FileText, Loader2, RefreshCw, Calendar, MapPin, Inbox
} from 'lucide-react';
import { complaintsApi } from '../lib/api';
import type { ComplaintResponse } from '../lib/api';

// ─── Status Badge Utilities ─────────────────────────────────
const STATUS_META = {
  submitted: { label: 'Submitted', class: 'badge-info' },
  assigned: { label: 'Assigned', class: 'badge-info' },
  'in_progress': { label: 'In Progress', class: 'badge-warning' },
  resolved: { label: 'Resolved', class: 'badge-success' },
  escalated: { label: 'Escalated', class: 'badge-danger' },
  'escalated_to_max': { label: 'Critical Esc.', class: 'badge-danger' }
};

interface ProgressState {
  notes: string;
  checklist: Array<{ task: string; checked: boolean }>;
}

// ─── Countdown Timer Component ─────────────────────────────
function TickingTimer({ deadline, status, onOverdue }: { deadline?: string; status: string; onOverdue?: () => void }) {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isUrgent, setIsUrgent] = useState<boolean>(false);

  useEffect(() => {
    if (!deadline || ['resolved', 'escalated_to_max'].includes(status)) {
      setTimeLeft('');
      setIsUrgent(false);
      return;
    }

    const updateTimer = () => {
      const now = new Date().getTime();
      const target = new Date(deadline).getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft('Escalation Overdue');
        setIsUrgent(true);
        if (onOverdue) onOverdue();
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
        setIsUrgent(diff < 60000); // under 1 minute
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [deadline, status]);

  if (!timeLeft) return null;

  const isOverdue = timeLeft === 'Escalation Overdue';

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.4rem',
      padding: '0.4rem 0.8rem',
      background: isOverdue || isUrgent ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)',
      border: `1px solid ${isOverdue || isUrgent ? 'var(--color-danger)' : 'var(--color-warning)'}`,
      borderRadius: '0.625rem',
      fontSize: '0.85rem',
      fontWeight: 700,
      color: isOverdue || isUrgent ? '#f87171' : '#fbbf24',
    }} className="shake">
      <Clock size={14} className={isOverdue || isUrgent ? 'animate-pulse' : ''} />
      <span>{timeLeft}</span>
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────
export default function OfficerDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState<ComplaintResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Unsaved workspace progress mapped by complaint ID
  const [progressMap, setProgressMap] = useState<Record<string, ProgressState>>({});
  // Add subtask inputs mapped by complaint ID
  const [newTasks, setNewTasks] = useState<Record<string, string>>({});
  // Save/Resolve loading state mapped by complaint ID
  const [actionLoading, setActionLoading] = useState<Record<string, 'save' | 'resolve' | null>>({});

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  // Load Assigned Tasks
  const loadAssignedTasks = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await complaintsApi.getAssigned();
      setComplaints(res.data);

      // Prepopulate workspace states
      const initialProgress: Record<string, ProgressState> = {};
      res.data.forEach(c => {
        try {
          const parsed = JSON.parse(c.currentWorkProgress || '{}');
          initialProgress[c.id] = {
            notes: parsed.notes || '',
            checklist: parsed.checklist || []
          };
        } catch {
          initialProgress[c.id] = {
            notes: c.currentWorkProgress || '',
            checklist: []
          };
        }
      });
      setProgressMap(initialProgress);
    } catch (err) {
      console.error('Failed to load assigned complaints:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAssignedTasks();
  }, []);

  // Live calculation of stats counters
  const totalAssigned = complaints.filter(c => c.status !== 'resolved').length;
  const resolvedCount = complaints.filter(c => c.status === 'resolved').length;

  const nowTime = new Date().getTime();
  const nearDeadline = complaints.filter(c => {
    if (c.status === 'resolved' || !c.escalationDeadline) return false;
    const diff = new Date(c.escalationDeadline).getTime() - nowTime;
    return diff <= 60000; // Overdue or under 1 minute
  }).length;

  // Handle Note Field Changes
  const handleNoteChange = (id: string, notes: string) => {
    setProgressMap(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        notes
      }
    }));
  };

  // Handle Toggle Checkbox
  const handleToggleCheck = (id: string, index: number) => {
    setProgressMap(prev => {
      const current = prev[id];
      const updatedChecklist = current.checklist.map((item, idx) =>
        idx === index ? { ...item, checked: !item.checked } : item
      );
      return {
        ...prev,
        [id]: {
          ...current,
          checklist: updatedChecklist
        }
      };
    });
  };

  // Add subtask
  const handleAddSubtask = (id: string) => {
    const taskText = newTasks[id]?.trim();
    if (!taskText) return;

    setProgressMap(prev => {
      const current = prev[id] || { notes: '', checklist: [] };
      return {
        ...prev,
        [id]: {
          ...current,
          checklist: [...current.checklist, { task: taskText, checked: false }]
        }
      };
    });

    setNewTasks(prev => ({ ...prev, [id]: '' }));
  };

  // Delete subtask
  const handleDeleteSubtask = (id: string, index: number) => {
    setProgressMap(prev => {
      const current = prev[id];
      const updatedChecklist = current.checklist.filter((_, idx) => idx !== index);
      return {
        ...prev,
        [id]: {
          ...current,
          checklist: updatedChecklist
        }
      };
    });
  };

  // Save Progress Logging Snapshot
  const handleSaveProgress = async (id: string) => {
    setActionLoading(prev => ({ ...prev, [id]: 'save' }));
    try {
      const state = progressMap[id];
      const jsonSnapshot = JSON.stringify({
        notes: state.notes,
        checklist: state.checklist
      });
      const res = await complaintsApi.updateProgress(id, jsonSnapshot);
      // update complaint in list
      setComplaints(prev => prev.map(c => c.id === id ? res.data : c));
    } catch (err) {
      console.error('Failed to save progress snapshot:', err);
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  // Resolve Action
  const handleResolve = async (id: string) => {
    if (!window.confirm('Are you sure you want to mark this complaint as resolved? This will halt the escalation countdown.')) {
      return;
    }
    setActionLoading(prev => ({ ...prev, [id]: 'resolve' }));
    try {
      const res = await complaintsApi.resolve(id);
      // update complaint in list
      setComplaints(prev => prev.map(c => c.id === id ? res.data : c));
    } catch (err) {
      console.error('Failed to resolve complaint:', err);
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  const getStatusMeta = (status: string) => {
    const cleanStatus = status.replace('-', '_');
    return STATUS_META[cleanStatus as keyof typeof STATUS_META] || { label: status, class: 'badge-info' };
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', padding: '1.5rem', backgroundImage: 'var(--gradient-bg)' }}>
      {/* Nav */}
      <nav className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1.5rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '1.25rem', background: 'linear-gradient(135deg, #1d4ed8, #2563eb)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.02em' }}>
            Officer Workbench
          </div>
          {user?.sector && (
            <div className="badge badge-info" style={{ marginTop: '0.25rem', fontSize: '0.7rem' }}>
              Sector: {user.sector.charAt(0).toUpperCase() + user.sector.slice(1)}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <button onClick={() => loadAssignedTasks(true)} disabled={refreshing} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9375rem', fontWeight: 600 }}>
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.9375rem', fontWeight: 600 }} className="hover:text-red-600 transition-colors">
            <LogOut size={16} /> Logout
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 1100, margin: '0 auto' }} className="page-enter">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.375rem' }}>
              Hello, {user?.name} 👋
            </h1>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem' }}>
              Process your assigned citizen grievances, maintain log checklists, and prevent SLA escalations.
            </p>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
          <div className="glass-card" style={{ padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'inline-flex', padding: '0.5rem', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.08)' }}>
              <Clock size={24} style={{ color: '#f59e0b' }} />
            </div>
            <div>
              <div style={{ fontFamily: 'Outfit, sans-serif', fontSize: '2rem', fontWeight: 800, color: 'var(--color-text-primary)', lineHeight: 1 }}>{totalAssigned}</div>
              <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.8125rem', marginTop: '0.25rem', fontWeight: 600 }}>Total Active Assigned</div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', border: nearDeadline > 0 ? '1px solid var(--color-danger)' : '1px solid var(--color-border)', boxShadow: nearDeadline > 0 ? '0 4px 20px rgba(239, 68, 68, 0.1)' : 'var(--glass-shadow)' }}>
            <div style={{ display: 'inline-flex', padding: '0.5rem', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.08)' }}>
              <AlertTriangle size={24} style={{ color: '#ef4444' }} className={nearDeadline > 0 ? 'animate-bounce' : ''} />
            </div>
            <div>
              <div style={{ fontFamily: 'Outfit, sans-serif', fontSize: '2rem', fontWeight: 800, color: nearDeadline > 0 ? '#ef4444' : 'var(--color-text-primary)', lineHeight: 1 }}>{nearDeadline}</div>
              <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.8125rem', marginTop: '0.25rem', fontWeight: 600 }}>Near Escalation SLA</div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'inline-flex', padding: '0.5rem', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.08)' }}>
              <CheckCircle2 size={24} style={{ color: '#10b981' }} />
            </div>
            <div>
              <div style={{ fontFamily: 'Outfit, sans-serif', fontSize: '2rem', fontWeight: 800, color: 'var(--color-text-primary)', lineHeight: 1 }}>{resolvedCount}</div>
              <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.8125rem', marginTop: '0.25rem', fontWeight: 600 }}>Total Resolved</div>
            </div>
          </div>
        </div>

        {/* Loading Indicator */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '5rem 0', gap: '1rem' }}>
            <Loader2 size={36} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9375rem' }}>Loading assigned complaints queue…</p>
          </div>
        ) : (
          /* Complaints Queue */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {complaints.length === 0 ? (
              <div className="glass-card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
                <Inbox size={48} style={{ color: 'var(--color-text-muted)', margin: '0 auto 1.25rem' }} />
                <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.5rem' }}>
                  No complaints assigned
                </h2>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9375rem', maxWidth: 380, margin: '0 auto' }}>
                  Hooray! Your sector queue is completely clear. Grab a coffee! ☕
                </p>
              </div>
            ) : (
              complaints.map(c => {
                const statusMeta = getStatusMeta(c.status);
                const workspace = progressMap[c.id] || { notes: '', checklist: [] };
                const isSaving = actionLoading[c.id] === 'save';
                const isResolving = actionLoading[c.id] === 'resolve';
                const isCompleted = c.status === 'resolved';

                return (
                  <div
                    key={c.id}
                    className="glass-card"
                    style={{
                      padding: '1.5rem',
                      border: isCompleted ? '1px solid rgba(16,185,129,0.2)' : '1px solid var(--color-border)',
                      opacity: isCompleted ? 0.85 : 1,
                      transition: 'opacity 0.2s'
                    }}
                  >
                    {/* Header info */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                          <span className="badge badge-info" style={{ textTransform: 'uppercase', fontSize: '0.65rem' }}>
                            {c.category}
                          </span>
                          <span className={`badge ${statusMeta.class}`}>
                            {statusMeta.label}
                          </span>
                          {c.escalationLevel > 1 && (
                            <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>
                              Level {c.escalationLevel} Overdue
                            </span>
                          )}
                        </div>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                          {c.title}
                        </h3>
                        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                          ID: <strong style={{ color: 'var(--color-text-secondary)' }}>{c.id}</strong> • Submitted: {new Date(c.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <TickingTimer
                          deadline={c.escalationDeadline}
                          status={c.status}
                          onOverdue={() => {
                            // trigger list refresh if time expires to reload assignments
                            loadAssignedTasks(false);
                          }}
                        />
                      </div>
                    </div>

                    {/* Complaint details row */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
                      <div>
                        <h4 style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '0.4rem', fontWeight: 600 }}>Citizen Request</h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-primary)', lineHeight: '1.5', background: '#f8fafc', border: '1px solid var(--color-border)', padding: '0.75rem', borderRadius: '0.5rem' }}>
                          {c.description}
                        </p>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem', fontSize: '0.8rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--color-text-secondary)' }}>
                            <MapPin size={12} style={{ color: 'var(--color-primary)' }} />
                            <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{c.address}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--color-text-secondary)' }}>
                            <Calendar size={12} style={{ color: 'var(--color-primary)' }} />
                            <span>Occurred: {new Date(c.timeOfOccurrence).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      {/* WORKBENCH ACTIONS / PROGRESS SNAPS */}
                      <div style={{ borderLeft: '1px solid var(--color-border)', paddingLeft: '1.5rem' }}>
                        <h4 style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <CheckSquare size={14} style={{ color: 'var(--color-primary)' }} />
                          Checklist & Actions
                        </h4>

                        {/* Interactive checklist builder */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.75rem' }}>
                          {workspace.checklist.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <button
                                disabled={isCompleted}
                                onClick={() => handleToggleCheck(c.id, idx)}
                                style={{ background: 'none', border: 'none', padding: 0, cursor: isCompleted ? 'default' : 'pointer', color: item.checked ? 'var(--color-success)' : 'var(--color-text-muted)', display: 'flex', alignItems: 'center' }}
                              >
                                {item.checked ? <CheckSquare size={16} /> : <Square size={16} />}
                              </button>
                              <span style={{
                                fontSize: '0.85rem',
                                color: item.checked ? 'var(--color-text-muted)' : 'var(--color-text-primary)',
                                textDecoration: item.checked ? 'line-through' : 'none',
                                flex: 1
                              }}>
                                {item.task}
                              </span>
                              {!isCompleted && (
                                <button
                                  onClick={() => handleDeleteSubtask(c.id, idx)}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-danger)', opacity: 0.6 }}
                                  onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                                  onMouseLeave={(e) => e.currentTarget.style.opacity = '0.6'}
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          ))}

                          {/* Add task bar */}
                          {!isCompleted && (
                            <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.25rem' }}>
                              <input
                                className="input-base"
                                placeholder="Add checklist milestone..."
                                style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                                value={newTasks[c.id] || ''}
                                onChange={(e) => setNewTasks(prev => ({ ...prev, [c.id]: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleAddSubtask(c.id);
                                }}
                              />
                              <button
                                onClick={() => handleAddSubtask(c.id)}
                                style={{
                                  padding: '0.35rem 0.65rem',
                                  background: 'rgba(37,99,235,0.05)',
                                  border: '1px solid var(--color-primary)',
                                  borderRadius: '0.5rem',
                                  cursor: 'pointer',
                                  color: 'var(--color-primary)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Progress Logger Notes */}
                        <div style={{ marginBottom: '1rem' }}>
                          <h4 style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '0.35rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <FileText size={14} style={{ color: 'var(--color-primary)' }} />
                            Progress Notes
                          </h4>
                          <textarea
                            disabled={isCompleted}
                            className="input-base"
                            placeholder="Describe investigative progress or actions taken..."
                            style={{ minHeight: '60px', resize: 'vertical', fontSize: '0.85rem', padding: '0.5rem' }}
                            value={workspace.notes}
                            onChange={(e) => handleNoteChange(c.id, e.target.value)}
                          />
                        </div>

                        {/* Actions Row */}
                        {!isCompleted && (
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              onClick={() => handleSaveProgress(c.id)}
                              disabled={isSaving || isResolving}
                              className="btn-secondary"
                              style={{
                                flex: 1,
                                padding: '0.5rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.35rem',
                                fontSize: '0.8rem',
                                fontWeight: 600,
                              }}
                            >
                              {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                              <span>{isSaving ? 'Saving...' : 'Save Log Snapshot'}</span>
                            </button>

                            <button
                              onClick={() => handleResolve(c.id)}
                              disabled={isSaving || isResolving}
                              style={{
                                flex: 1,
                                padding: '0.5rem',
                                background: 'var(--color-success)',
                                border: 'none',
                                borderRadius: '0.5rem',
                                cursor: 'pointer',
                                color: '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.35rem',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                transition: 'all 0.2s',
                                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = '#059669'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-success)'}
                            >
                              {isResolving ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                              <span>{isResolving ? 'Resolving...' : 'Mark Resolved'}</span>
                            </button>
                          </div>
                        )}

                        {isCompleted && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--color-success)', fontSize: '0.85rem', fontWeight: 600 }}>
                            <CheckCircle2 size={14} />
                            <span>Grievance Resolved on {c.resolvedAt ? new Date(c.resolvedAt).toLocaleString() : 'N/A'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
