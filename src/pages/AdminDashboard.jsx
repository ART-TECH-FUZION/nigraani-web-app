import { useState, useEffect } from 'react';
import useAuthStore from '../store/authStore';
import useComplaintStore from '../store/complaintStore';
import StatCard from '../components/StatCard';
import SeverityBadge from '../components/SeverityBadge';
import './Dashboard.css';

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const { complaints, fetchComplaints, loading } = useComplaintStore();
  const [contractors, setContractors] = useState([]);
  const [localLoading, setLocalLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'assigned', 'resolved'

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('nigrani_token');
      try {
        await fetchComplaints();
        const conRes = await fetch('http://localhost:5001/api/management/admin/contractors', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const conData = await conRes.json();
        setContractors(conData);
      } catch (err) {
        console.error('Admin fetch error:', err);
      } finally {
        setLocalLoading(false);
      }
    };

    fetchData();
  }, [fetchComplaints]);

  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status === 'pending').length,
    resolved: complaints.filter(c => c.status === 'resolved').length,
    assigned: complaints.filter(c => c.status === 'assigned' || c.status === 'in_progress').length,
  };

  const getFilteredComplaints = () => {
    if (filter === 'all') return complaints;
    if (filter === 'pending') return complaints.filter(c => c.status === 'pending');
    if (filter === 'assigned') return complaints.filter(c => c.status === 'assigned' || c.status === 'in_progress');
    if (filter === 'resolved') return complaints.filter(c => c.status === 'resolved');
    return complaints;
  };

  if (loading) return <div className="loading-screen">Loading Command Center...</div>;

  const filteredList = getFilteredComplaints();

  return (
    <div className="dashboard admin-dashboard">
      <div className="dashboard__greeting">
        <div className="dashboard__greeting-text">
          <span className="dashboard__greeting-label">Municipal Command Center</span>
          <h2 className="dashboard__greeting-name">Welcome, {user?.full_name} 🏛️</h2>
          <p className="dashboard__greeting-subtitle">City Oversight & Management (Interactive Filter Active)</p>
        </div>
      </div>

      <div className="dashboard__stats dashboard__stats--grid-4">
        <StatCard 
          icon="fa-list-ul" 
          label="Total Issues" 
          value={stats.total} 
          color="var(--primary)" 
          onClick={() => setFilter('all')} 
          isActive={filter === 'all'} 
        />
        <StatCard 
          icon="fa-clock" 
          label="Pending Assignment" 
          value={stats.pending} 
          color="var(--warning)" 
          onClick={() => setFilter('pending')} 
          isActive={filter === 'pending'} 
        />
        <StatCard 
          icon="fa-hammer" 
          label="Assigned / Active" 
          value={stats.assigned} 
          color="var(--info)" 
          onClick={() => setFilter('assigned')} 
          isActive={filter === 'assigned'} 
        />
        <StatCard 
          icon="fa-check-double" 
          label="Resolved Cases" 
          value={stats.resolved} 
          color="var(--success)" 
          onClick={() => setFilter('resolved')} 
          isActive={filter === 'resolved'} 
        />
      </div>

      <section className="dashboard__section" style={{ marginTop: '2rem' }}>
        <div className="dashboard__section-header">
          <h2>
            {filter === 'all' && 'All Municipal Reports'}
            {filter === 'pending' && 'Pending Tasks (Needs Action)'}
            {filter === 'assigned' && 'Assigned & In-Progress Tasks'}
            {filter === 'resolved' && 'Resolved Cases'}
          </h2>
          <div 
            className="badge" 
            style={{ 
              backgroundColor: filter === 'pending' ? 'var(--warning)' : filter === 'assigned' ? 'var(--info)' : filter === 'resolved' ? 'var(--success)' : 'var(--primary)',
              color: '#fff' 
            }}
          >
            {filteredList.length} {filteredList.length === 1 ? 'Report' : 'Reports'} Showing
          </div>
        </div>
        
        <div className="admin__complaint-list animate-fade-in">
          {filteredList.map(c => {
            const isPending = c.status === 'pending';
            const isAssigned = c.status === 'assigned' || c.status === 'in_progress';
            const isResolved = c.status === 'resolved';

            return (
              <div 
                key={c.id} 
                className="admin__card" 
                style={{ 
                  borderLeft: `4px solid ${isPending ? 'var(--warning)' : isAssigned ? 'var(--info)' : isResolved ? 'var(--success)' : 'var(--gray-300)'}` 
                }}
              >
                <div className="admin__card-content">
                  <div className="admin__card-info">
                    <div className="flex-between">
                      <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700' }}>{c.title}</h3>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <SeverityBadge severity={c.severity} size="sm" />
                        <span className={`status-pill status-pill--${c.status}`} style={{ textTransform: 'capitalize' }}>
                          {c.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                    <p className="admin__card-meta" style={{ margin: '8px 0 4px' }}>
                      <i className="fas fa-location-dot" /> <strong>{c.ward_name}</strong> · Reported by {c.reported_by}
                    </p>
                    <p className="admin__card-meta" style={{ margin: '4px 0' }}>
                      <i className="fas fa-clock" /> Reported on: {new Date(c.created_at).toLocaleDateString()}
                    </p>
                    
                    {c.contractor_id ? (
                      <p className="admin__card-meta" style={{ color: 'var(--primary)', fontWeight: '600', margin: '8px 0 0' }}>
                        <i className="fas fa-user-shield" /> Assigned Contractor: <strong>{c.contractor_name || `Contractor #${c.contractor_id}`}</strong>
                      </p>
                    ) : (
                      <p className="admin__card-meta" style={{ color: 'var(--warning)', fontWeight: '600', margin: '8px 0 0' }}>
                        <i className="fas fa-triangle-exclamation" /> Unassigned · Awaiting Allocation
                      </p>
                    )}
                  </div>
                  
                  {isPending && (
                    <div className="admin__actions" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
                      <div className="input-group">
                        <select 
                          className="form-input" 
                          onChange={(e) => handleAssign(c.id, e.target.value)}
                          style={{ minWidth: '180px', border: '1px solid var(--gray-300)', padding: '6px 12px', borderRadius: '6px' }}
                        >
                          <option value="">Select Contractor</option>
                          {contractors.map(con => (
                            <option key={con.id} value={con.id}>{con.full_name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {filteredList.length === 0 && (
            <div className="empty-state" style={{ padding: '3rem', textAlign: 'center' }}>
              <div className="empty-state__icon" style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏛️</div>
              <h3>No Reports to Display</h3>
              <p>Try switching to another filter or check back later.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );

  async function handleAssign(complaintId, contractorId) {
    if (!contractorId) return;
    const token = localStorage.getItem('nigrani_token');
    try {
      const res = await fetch('http://localhost:5001/api/management/admin/assign', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          complaint_id: complaintId,
          contractor_id: parseInt(contractorId),
          deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 week
          budget: 5000
        })
      });

      if (res.ok) {
        await fetchComplaints();
        alert('Task successfully assigned to contractor.');
      }
    } catch (err) {
      console.error('Assign error:', err);
    }
  }
}
