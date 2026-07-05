import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import './EditProfile.css';

export default function EditProfile() {
  const navigate = useNavigate();
  const { user, updateProfile, loading: saving, error } = useAuthStore();
  
  const [name, setName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [ward, setWard] = useState(user?.ward_id || '');
  const [wards, setWards] = useState([]);

  useEffect(() => {
    fetch('http://localhost:5001/api/wards')
      .then(res => res.json())
      .then(data => setWards(data))
      .catch(err => console.error('Error fetching wards:', err));
  }, []);
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ full_name: name, phone, ward_id: ward });
      navigate('/profile');
    } catch (err) {
      console.error('Update failed:', err);
    }
  };

  return (
    <div className="edit-profile animate-fade-in">
      <div className="edit-profile__header">
        <button className="edit-profile__back" onClick={() => navigate(-1)}>
          <i className="fas fa-arrow-left" />
        </button>
        <h1>Edit Profile</h1>
      </div>

      <form className="edit-profile__form" onSubmit={handleSubmit}>
        <div className="edit-profile__avatar-section">
          <div className="edit-profile__avatar">
            <i className="fas fa-user" />
          </div>
          <button type="button" className="btn btn-ghost btn-sm">Change Photo</button>
        </div>

        <div className="form-group">
          <label className="form-label">Full Name</label>
          <input 
            className="form-input" 
            type="text" 
            value={name} 
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Phone Number</label>
          <input 
            className="form-input" 
            type="tel" 
            value={phone} 
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter phone number"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Ward / Location</label>
          <select 
            className="form-input" 
            value={ward} 
            onChange={(e) => setWard(e.target.value)}
            required
          >
            <option value="">Select your ward</option>
            {wards.map(w => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>

        <div className="edit-profile__actions">
          <button 
            type="submit" 
            className="btn btn-primary btn-full"
            disabled={saving}
          >
            {saving ? 'Saving Changes...' : 'Save Changes'}
          </button>
          <button 
            type="button" 
            className="btn btn-ghost btn-full" 
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
