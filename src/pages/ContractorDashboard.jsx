import { useState, useEffect } from 'react';
import useAuthStore from '../store/authStore';
import StatCard from '../components/StatCard';
import SeverityBadge from '../components/SeverityBadge';
import './Dashboard.css';

export default function ContractorDashboard() {
  const { user } = useAuthStore();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'active', 'finished'

  useEffect(() => {
    const fetchTasks = async () => {
      const token = localStorage.getItem('nigrani_token');
      try {
        const res = await fetch('http://localhost:5001/api/management/contractor/tasks', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (Array.isArray(data)) {
          setTasks(data);
        } else {
          console.error('Expected an array of tasks but got:', data);
          setTasks([]);
        }
      } catch (err) {
        console.error('Contractor fetch error:', err);
        setTasks([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, []);

  const stats = {
    total: tasks.length,
    pending: tasks.filter(t => t.complaint_status === 'assigned').length,
    inProgress: tasks.filter(t => t.complaint_status === 'in_progress').length,
    resolved: tasks.filter(t => t.complaint_status === 'resolved').length,
  };

  const getFilteredTasks = () => {
    if (filter === 'all') return tasks;
    if (filter === 'active') return tasks.filter(t => t.complaint_status === 'assigned' || t.complaint_status === 'in_progress');
    if (filter === 'finished') return tasks.filter(t => t.complaint_status === 'resolved');
    return tasks;
  };

  if (loading) return <div className="loading-screen">Loading Jobs...</div>;

  const filteredTasksList = getFilteredTasks();

  return (
    <div className="dashboard contractor-dashboard">
      <div className="dashboard__greeting">
        <div className="dashboard__greeting-text">
          <span className="dashboard__greeting-label">Field Worker Portal</span>
          <h2 className="dashboard__greeting-name">Hello, {user?.full_name} 👷</h2>
          <p className="dashboard__greeting-subtitle">Assignments & Job Center (Interactive Filter Active)</p>
        </div>
      </div>

      <div className="dashboard__stats dashboard__stats--grid-3">
        <StatCard 
          icon="fa-briefcase" 
          label="Total Jobs" 
          value={stats.total} 
          color="var(--primary)" 
          onClick={() => setFilter('all')} 
          isActive={filter === 'all'} 
        />
        <StatCard 
          icon="fa-spinner" 
          label="Active Jobs" 
          value={stats.pending + stats.inProgress} 
          color="var(--warning)" 
          onClick={() => setFilter('active')} 
          isActive={filter === 'active'} 
        />
        <StatCard 
          icon="fa-check-circle" 
          label="Finished Jobs" 
          value={stats.resolved} 
          color="var(--success)" 
          onClick={() => setFilter('finished')} 
          isActive={filter === 'finished'} 
        />
      </div>

      <section className="dashboard__section">
        <div className="dashboard__section-header">
          <h2>
            {filter === 'all' && 'My Assignments (All)'}
            {filter === 'active' && 'Active Work in Progress'}
            {filter === 'finished' && 'Finished Assignments'}
          </h2>
          <div 
            className="badge" 
            style={{ 
              backgroundColor: filter === 'active' ? 'var(--warning)' : filter === 'finished' ? 'var(--success)' : 'var(--primary)',
              color: '#fff' 
            }}
          >
            {filteredTasksList.length} {filteredTasksList.length === 1 ? 'Job' : 'Jobs'}
          </div>
        </div>

        <div className="contractor__task-list animate-fade-in">
          {filteredTasksList.map(t => {
            const isAssigned = t.complaint_status === 'assigned';
            const isInProgress = t.complaint_status === 'in_progress';
            const isResolved = t.complaint_status === 'resolved';

            return (
              <div 
                key={t.id} 
                className="admin__card" 
                style={{ 
                  borderLeft: `4px solid ${isAssigned ? 'var(--info)' : isInProgress ? 'var(--warning)' : isResolved ? 'var(--success)' : 'var(--gray-300)'}` 
                }}
              >
                <div className="admin__card-content">
                  <div className="admin__card-info">
                    <div className="flex-between">
                      <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700' }}>{t.title}</h3>
                      <span className={`status-pill status-pill--${t.complaint_status}`} style={{ textTransform: 'capitalize' }}>
                        <i className={`fas ${isResolved ? 'fa-check' : 'fa-clock'}`} style={{ marginRight: '4px' }} />
                        {t.complaint_status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="admin__card-meta" style={{ margin: '8px 0 4px' }}>
                      <i className="fas fa-location-dot" /> {t.address}
                    </p>
                    <p className="admin__card-meta" style={{ margin: '4px 0' }}>
                      <i className="fas fa-calendar-check" /> Deadline: {new Date(t.deadline).toLocaleDateString()}
                    </p>
                  </div>
                  
                  <div className="admin__actions" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
                    {isAssigned && (
                      <button 
                        className="btn btn-primary" 
                        onClick={() => updateStatus(t.complaint_id, 'in_progress')}
                        style={{ padding: '6px 16px', borderRadius: '6px', fontSize: '0.9rem', whiteSpace: 'nowrap' }}
                      >
                        Start Work 🛠️
                      </button>
                    )}
                    {isInProgress && (
                      <button 
                        className="btn btn-success" 
                        onClick={() => updateStatus(t.complaint_id, 'resolved')}
                        style={{ padding: '6px 16px', borderRadius: '6px', fontSize: '0.9rem', whiteSpace: 'nowrap' }}
                      >
                        Complete ✅
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {filteredTasksList.length === 0 && (
            <div className="empty-state" style={{ padding: '3rem', textAlign: 'center' }}>
              <div className="empty-state__icon" style={{ fontSize: '3rem', marginBottom: '1rem' }}>☕</div>
              <h3>No Jobs Here</h3>
              <p>No assignments found for this status. Enjoy your break!</p>
            </div>
          )}
        </div>
      </section>

      <section className="dashboard__section" style={{ animationDelay: '0.2s' }} id="contractor-performance">
        <div className="dashboard__section-header">
          <h2>Performance & Analytics</h2>
        </div>
        
        <div className="contractor-analytics">
          <div className="contractor-analytics__grid">
            <div className="analytics-card card">
              <span className="text-label" style={{ marginBottom: 6 }}>Worker Rating</span>
              <div className="analytics-card__rating">4.8</div>
              <div className="analytics-card__stars">
                <i className="fas fa-star" />
                <i className="fas fa-star" />
                <i className="fas fa-star" />
                <i className="fas fa-star" />
                <i className="fas fa-star-half-stroke" />
              </div>
              <span className="text-caption">Top 5% in Pune City</span>
            </div>
            
            <div className="analytics-card card">
              <span className="text-label" style={{ marginBottom: 6 }}>Avg. Resolution</span>
              <div className="analytics-card__speed">2.4d</div>
              <div className="analytics-card__growth">
                <i className="fas fa-arrow-trend-up" /> 15% faster
              </div>
              <span className="text-caption">City average: 3.5 days</span>
            </div>
          </div>
          
          <div className="chart-card card">
            <div className="chart-card__title">
              <i className="fas fa-chart-simple" style={{ color: 'var(--primary)' }} /> Monthly Jobs Resolved
            </div>
            <div className="chart-card__container">
              <div className="chart-bar" style={{ height: '55%' }}>
                <span className="chart-bar__value">12</span>
                <span className="chart-bar__label">Feb</span>
              </div>
              <div className="chart-bar" style={{ height: '80%' }}>
                <span className="chart-bar__value">18</span>
                <span className="chart-bar__label">Mar</span>
              </div>
              <div className="chart-bar" style={{ height: '65%' }}>
                <span className="chart-bar__value">15</span>
                <span className="chart-bar__label">Apr</span>
              </div>
              <div className="chart-bar" style={{ height: '100%' }}>
                <span className="chart-bar__value">22</span>
                <span className="chart-bar__label">May</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom spacer for nav */}
      <div style={{ height: 'var(--bottom-nav-height)' }} />
    </div>
  );

  async function updateStatus(complaintId, status) {
    const token = localStorage.getItem('nigrani_token');
    try {
      const res = await fetch(`http://localhost:5001/api/management/tasks/${complaintId}/status`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ status })
      });

      if (res.ok) {
        setTasks(prev => prev.map(t => t.complaint_id === complaintId ? { ...t, complaint_status: status } : t));
      }
    } catch (err) {
      console.error('Update status error:', err);
    }
  }
}
