import { create } from 'zustand';

const API_BASE = 'http://localhost:5001/api/auth';

const getStoredUser = () => {
  try {
    const user = localStorage.getItem('nigrani_user');
    return user ? JSON.parse(user) : null;
  } catch (e) {
    return null;
  }
};

const getStoredToken = () => {
  return localStorage.getItem('nigrani_token') || null;
};

const useAuthStore = create((set) => {
  const initialUser = getStoredUser();
  const initialToken = getStoredToken();
  
  return {
    user: initialUser,
    isAuthenticated: !!(initialUser && initialToken),
    isFirstLaunch: !localStorage.getItem('nigrani_onboarded'),
    error: null,
    loading: false,

    login: async (email, password) => {
      set({ loading: true, error: null });
      try {
        const response = await fetch(`${API_BASE}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (!response.ok) throw new Error(data.message || 'Login failed');

        localStorage.setItem('nigrani_token', data.token);
        localStorage.setItem('nigrani_user', JSON.stringify(data.user));
        set({ user: data.user, isAuthenticated: true, loading: false });
      } catch (err) {
        set({ error: err.message, loading: false });
        throw err;
      }
    },

    register: async (userData) => {
      set({ loading: true, error: null });
      try {
        const response = await fetch(`${API_BASE}/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(userData),
        });

        const data = await response.json();

        if (!response.ok) throw new Error(data.message || 'Registration failed');

        localStorage.setItem('nigrani_token', data.token);
        localStorage.setItem('nigrani_user', JSON.stringify(data.user));
        set({ user: data.user, isAuthenticated: true, loading: false });
      } catch (err) {
        set({ error: err.message, loading: false });
        throw err;
      }
    },

    logout: () => {
      localStorage.removeItem('nigrani_token');
      localStorage.removeItem('nigrani_user');
      set({ user: null, isAuthenticated: false });
    },

    completeOnboarding: () => {
      localStorage.setItem('nigrani_onboarded', 'true');
      set({ isFirstLaunch: false });
    },

    loadUser: () => {
      const storedUser = localStorage.getItem('nigrani_user');
      const storedToken = localStorage.getItem('nigrani_token');
      if (storedUser && storedToken) {
        set({ user: JSON.parse(storedUser), isAuthenticated: true });
      }
    },

    updateProfile: async (updates) => {
      set({ loading: true, error: null });
      const token = localStorage.getItem('nigrani_token');
      try {
        const response = await fetch(`${API_BASE}/profile`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(updates),
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Update failed');

        localStorage.setItem('nigrani_user', JSON.stringify(data.user));
        set({ user: data.user, loading: false });
      } catch (err) {
        set({ error: err.message, loading: false });
        throw err;
      }
    }
  };
});

export default useAuthStore;
