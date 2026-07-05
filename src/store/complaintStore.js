import { create } from 'zustand';

const API_BASE = 'http://localhost:5001/api/complaints';

const useComplaintStore = create((set, get) => ({
  complaints: [],
  loading: false,
  error: null,
  activeFilter: 'all',

  setFilter: (filter) => set({ activeFilter: filter }),

  // Initialize: Fetch all complaints from DB
  fetchComplaints: async () => {
    set({ loading: true });
    try {
      const res = await fetch(API_BASE);
      const data = await res.json();
      // Normalize snake_case to camelCase and construct standard client model
      const normalized = data.map(c => ({
        ...c,
        userId: c.user_id,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
        location: {
          type: 'Point',
          coordinates: [parseFloat(c.longitude) || 73.8567, parseFloat(c.latitude) || 18.5204]
        },
        ward: c.ward_name || 'Ward 14 — Deccan',
        upvotes: c.upvotes || 0,
        upvotedBy: c.upvotedBy || [],
        timeline: c.timeline || [
          { status: 'pending', date: c.created_at, title: 'Report Filed', description: 'Filed via mobile app.' },
          ...(c.status !== 'pending' ? [
            { status: c.status, date: c.updated_at || c.created_at, title: `Status: ${c.status.replace('_', ' ')}`, description: `The report is now ${c.status.replace('_', ' ')}.` }
          ] : [])
        ]
      }));
      set({ complaints: normalized, loading: false });
    } catch (err) {
      set({ error: 'Failed to load reports', loading: false });
    }
  },

  // Fetch only my complaints
  fetchUserComplaints: async () => {
    const token = localStorage.getItem('nigrani_token');
    if (!token) return;
    
    set({ loading: true });
    try {
      const res = await fetch(`${API_BASE}/my`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      const normalized = data.map(c => ({
        ...c,
        userId: c.user_id,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
        location: {
          type: 'Point',
          coordinates: [parseFloat(c.longitude) || 73.8567, parseFloat(c.latitude) || 18.5204]
        },
        ward: c.ward_name || 'Ward 14 — Deccan',
        upvotes: c.upvotes || 0,
        upvotedBy: c.upvotedBy || [],
        timeline: c.timeline || [
          { status: 'pending', date: c.created_at, title: 'Report Filed', description: 'Filed via mobile app.' },
          ...(c.status !== 'pending' ? [
            { status: c.status, date: c.updated_at || c.created_at, title: `Status: ${c.status.replace('_', ' ')}`, description: `The report is now ${c.status.replace('_', ' ')}.` }
          ] : [])
        ]
      }));
      set({ complaints: normalized, loading: false });
    } catch (err) {
      set({ error: 'Failed to load your reports', loading: false });
    }
  },

  addComplaint: async (complaintData, userId) => {
    const token = localStorage.getItem('nigrani_token');
    if (!token) throw new Error('Not authenticated');

    const latitude = complaintData.location?.coordinates[1] || null;
    const longitude = complaintData.location?.coordinates[0] || null;

    let ward_id = 14; // Default to Deccan
    const wardStr = (complaintData.ward || '').toLowerCase();
    if (wardStr.includes('aundh')) ward_id = 8;
    else if (wardStr.includes('deccan')) ward_id = 14;
    else if (wardStr.includes('kothrud')) ward_id = 15;
    else if (wardStr.includes('koregaon')) ward_id = 19;

    const payload = {
      category: complaintData.category,
      title: complaintData.title,
      description: complaintData.description,
      latitude,
      longitude,
      address: complaintData.address,
      severity: complaintData.severity,
      ward_id,
      photos: complaintData.photos || []
    };

    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) throw new Error('Failed to submit report');
      
      const newReport = await res.json();
      
      // Update local state immediately
      set((state) => ({
        complaints: [{ ...complaintData, ...newReport, created_at: new Date() }, ...state.complaints]
      }));
      
      return newReport.id;
    } catch (err) {
      console.error('Submit error:', err);
      throw err;
    }
  },

  getFilteredComplaints: () => {
    const { complaints, activeFilter } = get();
    if (activeFilter === 'all') return complaints;
    return complaints.filter(c => c.status === activeFilter);
  },

  getComplaintById: (id) => {
    return get().complaints.find(c => c.id === id);
  },

  toggleUpvote: async (complaintId, userId) => {
    if (!userId) return;
    set(state => ({
      complaints: state.complaints.map(c => {
        if (c.id === complaintId) {
          const upvotedBy = c.upvotedBy || [];
          const upvotes = c.upvotes || 0;
          if (upvotedBy.includes(userId)) {
            return {
              ...c,
              upvotedBy: upvotedBy.filter(uid => uid !== userId),
              upvotes: Math.max(0, upvotes - 1)
            };
          } else {
            return {
              ...c,
              upvotedBy: [...upvotedBy, userId],
              upvotes: upvotes + 1
            };
          }
        }
        return c;
      })
    }));
  },

  getStats: (userId) => {
    const complaints = get().complaints;
    // If we have a userId, we expect the store to already be filtered for that user (via fetchUserComplaints)
    // or we filter it here if it contains all complaints (Admin view)
    const viewComplaints = userId ? complaints.filter(c => c.user_id === userId || !c.user_id) : complaints;
    
    return {
      total: viewComplaints.length,
      pending: viewComplaints.filter(c => c.status === 'pending').length,
      inProgress: viewComplaints.filter(c => c.status === 'in_progress' || c.status === 'assigned').length,
      resolved: viewComplaints.filter(c => c.status === 'resolved').length,
      rejected: viewComplaints.filter(c => c.status === 'rejected').length,
    };
  }
}));

export default useComplaintStore;
