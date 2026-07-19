import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Search, Inbox, Clock, ThumbsUp, Mail, Phone, Shield, X,
  CheckCircle, MapPin, Calendar
} from 'lucide-react';
import { complaintsApi } from '../lib/api';
import type { ComplaintResponse, FoodEscalationOfficer, ComplaintDetailResponse } from '../lib/api';

// ─── Status Utilities ───────────────────────────────────────
const STATUS_META = {
  submitted: { label: 'Submitted', class: 'badge-info', color: '#22d3ee' },
  assigned: { label: 'Assigned', class: 'badge-info', color: '#3b82f6' },
  'in_progress': { label: 'In Progress', class: 'badge-warning', color: '#fbbf24' },
  resolved: { label: 'Resolved', class: 'badge-success', color: '#4ade80' },
  escalated: { label: 'Escalated', class: 'badge-danger', color: '#f87171' },
  'escalated_to_max': { label: 'Critical Esc.', class: 'badge-danger', color: '#ef4444' }
};

// ─── Countdown Timer Component ─────────────────────────────
function CountdownTimer({ deadline, status }: { deadline?: string; status: string }) {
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
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
        setIsUrgent(diff < 60000); // Urgent if less than 1 minute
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
      padding: '0.35rem 0.75rem',
      background: isOverdue || isUrgent ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)',
      border: `1px solid ${isOverdue || isUrgent ? 'var(--color-danger)' : 'var(--color-warning)'}`,
      borderRadius: '0.5rem',
      fontSize: '0.8rem',
      fontWeight: 600,
      color: isOverdue || isUrgent ? '#f87171' : '#fbbf24',
    }}>
      <Clock size={13} className={isOverdue || isUrgent ? 'animate-pulse' : ''} />
      <span>{timeLeft}</span>
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────
export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<ComplaintResponse[]>([]);
  const [officers, setOfficers] = useState<FoodEscalationOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ComplaintDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Upvote Local Cache
  const [votedIds, setVotedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('gh_voted_complaints') || '[]');
    } catch {
      return [];
    }
  });

  // Load Escalation Officers on Mount
  useEffect(() => {
    complaintsApi.getEscalationOfficers()
      .then(res => setOfficers(res.data))
      .catch(err => console.error('Failed to load escalation officers:', err));
  }, []);

  // Fetch Complaints List
  const fetchComplaints = useCallback(async (resetPage = false) => {
    setLoading(true);
    const targetPage = resetPage ? 0 : page;
    try {
      const res = await complaintsApi.list({
        query: searchQuery || undefined,
        category: categoryFilter || undefined,
        status: statusFilter || undefined,
        page: targetPage,
        size: 10,
        sort: 'createdAt,desc'
      });
      if (resetPage) {
        setComplaints(res.data.content);
        setPage(0);
      } else {
        setComplaints(prev => {
          const combined = [...prev, ...res.data.content];
          // deduplicate
          const uniqueMap = new Map();
          combined.forEach(c => uniqueMap.set(c.id, c));
          return Array.from(uniqueMap.values());
        });
      }
      setTotalPages(res.data.totalPages);
    } catch (err) {
      console.error('Error fetching complaints:', err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, categoryFilter, statusFilter, page]);

  // Trigger search on inputs change
  useEffect(() => {
    fetchComplaints(true);
  }, [categoryFilter, statusFilter]);

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchComplaints(true);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load Single Complaint Detail
  const handleSelectComplaint = async (id: string) => {
    setSelectedId(id);
    setLoadingDetail(true);
    try {
      const res = await complaintsApi.getDetail(id);
      setDetail(res.data);
    } catch (err) {
      console.error('Error fetching complaint details:', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedId(null);
    setDetail(null);
  };

  // Upvote Action
  const handleUpvote = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (votedIds.includes(id)) return;
    try {
      await complaintsApi.upvote(id);
      const newVoted = [...votedIds, id];
      setVotedIds(newVoted);
      localStorage.setItem('gh_voted_complaints', JSON.stringify(newVoted));

      // Update in main list
      setComplaints(prev => prev.map(c => c.id === id ? { ...c, voteCount: (c.voteCount || 0) + 1 } : c));

      // Update detail view if selected
      if (detail && detail.complaint.id === id) {
        setDetail(prev => prev ? {
          ...prev,
          voteCount: prev.voteCount + 1,
          complaint: { ...prev.complaint, voteCount: (prev.complaint.voteCount || 0) + 1 }
        } : null);
      }
    } catch (err: any) {
      console.error('Upvote failed:', err);
      if (err.response?.status === 409) {
        const newVoted = [...votedIds, id];
        setVotedIds(newVoted);
        localStorage.setItem('gh_voted_complaints', JSON.stringify(newVoted));
      }
    }
  };

  // Get status metadata safety helper
  const getStatusMeta = (status: string) => {
    const cleanStatus = status.replace('-', '_');
    return STATUS_META[cleanStatus as keyof typeof STATUS_META] || { label: status, class: 'badge-info', color: '#94a3b8' };
  };

  // Resolve timeline step officer details
  const getOfficerForLevel = (complaintCategory: string, level: number) => {
    if (complaintCategory.toLowerCase() === 'food') {
      const off = officers.find(o => o.escalationLevel === level);
      if (off) {
        return { name: off.name, email: off.email, phone: off.phone, title: getRoleTitleForLevel(level) };
      }
    }

    // fallback mapping for other categories
    const sectorFormatted = complaintCategory.charAt(0).toUpperCase() + complaintCategory.slice(1);
    return {
      name: `${sectorFormatted} Authority L${level}`,
      email: `${complaintCategory}.l${level}@gov.in`,
      phone: `+91-9876${level}00001`,
      title: getRoleTitleForLevel(level)
    };
  };

  const getRoleTitleForLevel = (level: number) => {
    switch (level) {
      case 1: return 'First-Line Field Officer';
      case 2: return 'Sector Nodal Representative';
      case 3: return 'Regional Grievance Director';
      case 4: return 'Senior Director / Chief Authority';
      default: return 'Grievance Officer';
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', padding: '1.5rem', backgroundImage: 'var(--gradient-bg)' }}>
      {/* Navbar */}
      <nav className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.875rem 1.5rem', marginBottom: '2rem' }}>
        <Link to="/" style={{ color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem', textDecoration: 'none', fontSize: '0.9375rem', fontWeight: 600 }}>
          <ArrowLeft size={16} /> Home
        </Link>
        <span style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '1.25rem', background: 'linear-gradient(135deg, #1d4ed8, #2563eb)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginLeft: 'auto', letterSpacing: '-0.02em' }}>
          Grievance Feed
        </span>
      </nav>

      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: selectedId ? '1fr 1fr' : '1fr', gap: '1.5rem', transition: 'all 0.3s ease' }}>
        {/* Main Feed Container */}
        <div>
          {/* Filters Bar */}
          <div className="glass-card" style={{ padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', pointerEvents: 'none' }} />
              <input
                className="input-base"
                placeholder="Fuzzy search title or description…"
                style={{ paddingLeft: '2.5rem' }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="input-base"
              style={{ width: 'auto', minWidth: 150 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="food">Food Sector</option>
              <option value="education">Education</option>
              <option value="roads">Roads Department</option>
              <option value="electricity">Electricity Board</option>
            </select>

            <select
              className="input-base"
              style={{ width: 'auto', minWidth: 150 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="assigned">Assigned</option>
              <option value="in-progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="escalated">Escalated</option>
              <option value="escalated-to-max">Critical Escalated</option>
            </select>
          </div>

          {/* Cards List */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }} className="page-enter">
            {complaints.map((c) => {
              const statusMeta = getStatusMeta(c.status);
              const isVoted = votedIds.includes(c.id);

              return (
                <div
                  key={c.id}
                  onClick={() => handleSelectComplaint(c.id)}
                  className="glass-card"
                  style={{
                    padding: '1.25rem',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, border-color 0.2s, box-shadow 0.2s',
                    border: selectedId === c.id ? '1px solid var(--color-primary)' : '1px solid var(--color-border)',
                    boxShadow: selectedId === c.id ? '0 4px 20px rgba(37, 99, 235, 0.12)' : 'var(--glass-shadow)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = 'var(--color-primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = selectedId === c.id ? 'var(--color-primary)' : 'var(--color-border)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.75rem' }}>
                    <div>
                      <span className="badge badge-info" style={{ textTransform: 'uppercase', fontSize: '0.65rem', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                        {c.category}
                      </span>
                      <h3 style={{ fontSize: '1.1rem', color: 'var(--color-text-primary)', fontWeight: 600 }}>
                        {c.title}
                      </h3>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        ID: {c.id} • Filed {new Date(c.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                      <span className={`badge ${statusMeta.class}`} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        {['escalated', 'escalated_to_max'].includes(c.status.replace('-', '_')) && (
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} className="animate-ping" />
                        )}
                        {statusMeta.label}
                      </span>
                      <CountdownTimer deadline={c.escalationDeadline} status={c.status} />
                    </div>
                  </div>

                  <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', lineHeight: '1.4', marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {c.description}
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem' }}>
                    <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      <span>Severity: <strong style={{ color: 'var(--color-text-secondary)' }}>{c.severity}</strong></span>
                      <span>Urgency: <strong style={{ color: 'var(--color-text-secondary)' }}>{c.urgency}</strong></span>
                    </div>

                    <button
                      onClick={(e) => handleUpvote(c.id, e)}
                      disabled={isVoted}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.4rem 0.8rem',
                        background: isVoted ? 'rgba(37, 99, 235, 0.1)' : 'rgba(37, 99, 235, 0.03)',
                        border: `1px solid ${isVoted ? 'var(--color-primary)' : 'var(--color-border)'}`,
                        borderRadius: '0.5rem',
                        color: isVoted ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: isVoted ? 'default' : 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      <ThumbsUp size={12} fill={isVoted ? 'var(--color-primary)' : 'none'} />
                      <span>{c.voteCount ?? 0} {isVoted ? 'Upvoted' : 'Upvote'}</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {complaints.length === 0 && !loading && (
              <div className="glass-card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
                <Inbox size={48} style={{ color: 'var(--color-text-muted)', margin: '0 auto 1.25rem' }} />
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.5rem' }}>
                  No complaints found
                </h2>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', maxWidth: 350, margin: '0 auto' }}>
                  Try adjusting your search filters or text criteria.
                </p>
              </div>
            )}

            {/* Load More Pagination */}
            {page < totalPages - 1 && (
              <button
                className="btn-primary"
                onClick={() => setPage(p => p + 1)}
                style={{ width: 'auto', margin: '1rem auto 0', padding: '0.5rem 1.5rem', fontSize: '0.875rem' }}
                disabled={loading}
              >
                {loading ? 'Loading...' : 'Load More Complaints'}
              </button>
            )}
          </div>
        </div>

        {/* Side Details & Timeline Panel */}
        {selectedId && (
          <div className="glass-card page-enter" style={{ padding: '1.5rem', position: 'sticky', top: '1.5rem', height: 'calc(100vh - 3rem)', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontFamily: 'Outfit, sans-serif', color: 'var(--color-text-primary)' }}>
                Complaint Details
              </h2>
              <button onClick={handleCloseDetail} style={{ background: 'none', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {loadingDetail ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '0.75rem' }}>
                <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>Loading logs & assets...</p>
              </div>
            ) : detail ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', flex: 1 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span className="badge badge-info" style={{ textTransform: 'uppercase' }}>
                      {detail.complaint.category}
                    </span>
                    <span className={`badge ${getStatusMeta(detail.complaint.status).class}`}>
                      {getStatusMeta(detail.complaint.status).label}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.25rem' }}>
                    {detail.complaint.title}
                  </h3>
                  <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
                    ID: {detail.complaint.id} • Filed by {detail.complaint.citizenName}
                  </p>
                </div>

                <div style={{ padding: '0.875rem', background: '#f8fafc', border: '1px solid var(--color-border)', borderRadius: '0.75rem', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-secondary)' }}>
                    <MapPin size={14} style={{ color: 'var(--color-primary)' }} />
                    <span>{detail.complaint.address} {detail.complaint.city ? `, ${detail.complaint.city}` : ''}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-secondary)' }}>
                    <Calendar size={14} style={{ color: 'var(--color-primary)' }} />
                    <span>Occurrence: {new Date(detail.complaint.timeOfOccurrence).toLocaleString()}</span>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginBottom: '0.375rem' }}>Description</h4>
                  <p style={{ color: 'var(--color-text-primary)', fontSize: '0.9rem', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                    {detail.complaint.description}
                  </p>
                </div>

                {/* Evidence Media Section */}
                {detail.media && detail.media.length > 0 && (
                  <div>
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>Evidence Media</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: '0.5rem' }}>
                      {detail.media.map(m => (
                        <a key={m.id} href={m.url} target="_blank" rel="noreferrer" style={{ borderRadius: '0.5rem', overflow: 'hidden', border: '1px solid var(--color-border)', height: 60, display: 'block' }}>
                          <img src={m.url} alt="evidence" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* ESCALATION TIMELINE */}
                <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h4 style={{ fontSize: '0.95rem', fontFamily: 'Outfit, sans-serif', color: 'var(--color-text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Shield size={16} style={{ color: 'var(--color-primary)' }} />
                      Escalation Timeline
                    </h4>
                    <CountdownTimer deadline={detail.complaint.escalationDeadline} status={detail.complaint.status} />
                  </div>

                  {/* Visual Timeline Steps Ladder */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'relative', paddingLeft: '0.5rem' }}>
                    {/* Vertical connector line */}
                    <div style={{
                      position: 'absolute',
                      left: '12px',
                      top: '10px',
                      bottom: '10px',
                      width: '2px',
                      background: 'var(--color-border)',
                      zIndex: 0
                    }} />

                    {[1, 2, 3, 4].map((lvl) => {
                      const officerInfo = getOfficerForLevel(detail.complaint.category, lvl);
                      const currentLvl = detail.complaint.escalationLevel;

                      // Completed: level of complaint is greater than this step, or complaint is resolved
                      const isCompleted = detail.complaint.status === 'resolved' || currentLvl > lvl;
                      // Active: complaint is active and current level matches this step
                      const isActive = detail.complaint.status !== 'resolved' && currentLvl === lvl;
                      // Max escalated special case
                      const isMaxOverdue = detail.complaint.status === 'escalated_to_max' && lvl === 4;

                      let stepColor = 'var(--color-text-muted)';
                      let borderStyle = '1px solid var(--color-border)';
                      let bgGlow = 'none';

                      if (isCompleted) {
                        stepColor = 'var(--color-success)';
                      } else if (isActive || isMaxOverdue) {
                        stepColor = detail.complaint.status.includes('escalated') ? 'var(--color-danger)' : 'var(--color-warning)';
                        borderStyle = `1px solid ${stepColor}`;
                        bgGlow = `0 4px 12px ${stepColor}20`;
                      }

                      return (
                        <div key={lvl} style={{ display: 'flex', gap: '1rem', position: 'relative', zIndex: 1 }}>
                          {/* Dot step marker */}
                          <div style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: isCompleted ? '#d1fae5' : (isActive || isMaxOverdue) ? (detail.complaint.status.includes('escalated') ? '#fee2e2' : '#fef3c7') : '#f1f5f9',
                            border: `2px solid ${stepColor}`,
                            boxShadow: bgGlow,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: stepColor,
                            fontWeight: 'bold',
                            fontSize: '0.75rem',
                            flexShrink: 0
                          }}>
                            {isCompleted ? <CheckCircle size={14} style={{ color: 'var(--color-success)' }} /> : lvl}
                          </div>

                          {/* Content Panel */}
                          <div
                            className="glass-card"
                            style={{
                              flex: 1,
                              padding: '0.85rem',
                              border: borderStyle,
                              background: (isActive || isMaxOverdue) ? '#ffffff' : '#f8fafc',
                              boxShadow: (isActive || isMaxOverdue) ? '0 4px 15px rgba(0,0,0,0.04)' : 'none'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                                LEVEL {lvl} • {officerInfo.title}
                              </span>
                              {(isActive || isMaxOverdue) && (
                                <span className={`badge ${detail.complaint.status.includes('escalated') ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: '0.6rem' }}>
                                  Active Stage
                                </span>
                              )}
                            </div>
                            <h5 style={{ fontSize: '0.9rem', color: 'var(--color-text-primary)', margin: '0.2rem 0' }}>
                              {officerInfo.name}
                            </h5>
                            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.4rem', fontSize: '0.75rem', color: 'var(--color-text-secondary)', flexWrap: 'wrap' }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                <Mail size={12} /> {officerInfo.email}
                              </span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                <Phone size={12} /> {officerInfo.phone}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Progress updates if any */}
                {detail.complaint.currentWorkProgress && (
                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>Active Work Progress</h4>
                    <div className="glass-card" style={{ padding: '0.85rem', fontSize: '0.85rem', background: 'rgba(16, 185, 129, 0.05)', borderColor: 'rgba(16, 185, 129, 0.2)' }}>
                      {(() => {
                        try {
                          const parsed = JSON.parse(detail.complaint.currentWorkProgress);
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {parsed.notes && (
                                <p style={{ fontStyle: 'italic', color: 'var(--color-text-primary)' }}>
                                  "{parsed.notes}"
                                </p>
                              )}
                              {parsed.checklist && parsed.checklist.length > 0 && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.25rem' }}>
                                  <strong style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Checklist Checklist Tasks:</strong>
                                  {parsed.checklist.map((item: any, idx: number) => (
                                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: item.checked ? 'var(--color-text-muted)' : 'var(--color-text-primary)' }}>
                                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: item.checked ? 'var(--color-success)' : 'var(--color-warning)' }} />
                                      <span style={{ textDecoration: item.checked ? 'line-through' : 'none' }}>{item.task}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        } catch {
                          return <p style={{ color: 'var(--color-text-primary)' }}>{detail.complaint.currentWorkProgress}</p>;
                        }
                      })()}
                    </div>
                  </div>
                )}

                {/* Bottom Upvote & Close button */}
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                  <button
                    onClick={(e) => handleUpvote(detail.complaint.id, e)}
                    disabled={votedIds.includes(detail.complaint.id)}
                    className="btn-primary"
                    style={{ flex: 1, padding: '0.65rem 1rem', fontSize: '0.875rem' }}
                  >
                    <ThumbsUp size={15} />
                    <span>{votedIds.includes(detail.complaint.id) ? 'Upvoted' : 'Upvote Grievance'}</span>
                  </button>
                  <button
                    onClick={handleCloseDetail}
                    className="btn-secondary"
                    style={{
                      padding: '0.65rem 1.25rem',
                      fontSize: '0.875rem'
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--color-text-muted)' }}>Could not load details</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
