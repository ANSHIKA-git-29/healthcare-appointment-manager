import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { patientApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';

const PatientProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [params] = useSearchParams();

  useEffect(() => {
    if (params.get('calendar') === 'connected') toast.success('Google Calendar connected!');
    if (params.get('calendar') === 'error') toast.error('Could not connect Google Calendar');
  }, [params]);

  useEffect(() => {
    patientApi
      .myProfile()
      .then(({ data }) => setProfile(data.data.patient))
      .catch(() => toast.error('Could not load profile'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await patientApi.updateMyProfile({
        dateOfBirth: profile.dateOfBirth,
        gender: profile.gender,
        bloodGroup: profile.bloodGroup,
        address: profile.address,
        allergies: profile.allergies,
      });
      setProfile(data.data.patient);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectCalendar = async () => {
    try {
      const { data } = await patientApi.getCalendarConnectUrl();
      window.location.href = data.data.url;
    } catch {
      toast.error('Could not start Google Calendar connection');
    }
  };

  if (loading) return <Spinner />;
  if (!profile) return null;

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>

      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-3">Account</h2>
        <p className="text-sm text-gray-600">{profile.user?.name}</p>
        <p className="text-sm text-gray-500">{profile.user?.email}</p>
      </div>

      <form onSubmit={handleSave} className="card space-y-4">
        <h2 className="font-semibold text-gray-800">Health Details</h2>
        <div>
          <label className="label">Date of birth</label>
          <input
            type="date"
            className="input"
            value={profile.dateOfBirth ? profile.dateOfBirth.slice(0, 10) : ''}
            onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Blood group</label>
          <input className="input" value={profile.bloodGroup || ''} onChange={(e) => setProfile({ ...profile, bloodGroup: e.target.value })} />
        </div>
        <div>
          <label className="label">Address</label>
          <input className="input" value={profile.address || ''} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </form>

      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-2">Google Calendar</h2>
        <p className="text-sm text-gray-500 mb-3">
          {profile.google?.connected
            ? 'Your personal Google Calendar is connected. New bookings will also appear there.'
            : 'Connect your Google Calendar to automatically receive appointment events.'}
        </p>
        <button className="btn-secondary" onClick={handleConnectCalendar}>
          {profile.google?.connected ? 'Reconnect' : 'Connect Google Calendar'}
        </button>
      </div>
    </div>
  );
};

export default PatientProfile;
