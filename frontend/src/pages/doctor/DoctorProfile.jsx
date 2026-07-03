import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { doctorApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DoctorProfile = () => {
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    doctorApi
      .myProfile()
      .then(({ data }) => setDoctor(data.data.doctor))
      .catch(() => toast.error('Could not load profile'))
      .finally(() => setLoading(false));
  }, []);

  const toggleDay = (dayOfWeek) => {
    setDoctor((prev) => {
      const exists = prev.workingHours.find((wh) => wh.dayOfWeek === dayOfWeek);
      const workingHours = exists
        ? prev.workingHours.filter((wh) => wh.dayOfWeek !== dayOfWeek)
        : [...prev.workingHours, { dayOfWeek, startTime: '09:00', endTime: '17:00' }];
      return { ...prev, workingHours };
    });
  };

  const updateDayTime = (dayOfWeek, field, value) => {
    setDoctor((prev) => ({
      ...prev,
      workingHours: prev.workingHours.map((wh) => (wh.dayOfWeek === dayOfWeek ? { ...wh, [field]: value } : wh)),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await doctorApi.updateMyProfile({
        bio: doctor.bio,
        qualifications: doctor.qualifications,
        experienceYears: doctor.experienceYears,
        consultationFee: doctor.consultationFee,
        slotDurationMinutes: doctor.slotDurationMinutes,
        workingHours: doctor.workingHours,
      });
      setDoctor(data.data.doctor);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;
  if (!doctor) return null;

  return (
    <form onSubmit={handleSave} className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>

      <div className="card space-y-4">
        <div>
          <label className="label">Bio</label>
          <textarea className="input" rows={3} value={doctor.bio || ''} onChange={(e) => setDoctor({ ...doctor, bio: e.target.value })} />
        </div>
        <div>
          <label className="label">Qualifications</label>
          <input className="input" value={doctor.qualifications || ''} onChange={(e) => setDoctor({ ...doctor, qualifications: e.target.value })} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Experience (yrs)</label>
            <input type="number" className="input" value={doctor.experienceYears || 0} onChange={(e) => setDoctor({ ...doctor, experienceYears: e.target.value })} />
          </div>
          <div>
            <label className="label">Fee (₹)</label>
            <input type="number" className="input" value={doctor.consultationFee || 0} onChange={(e) => setDoctor({ ...doctor, consultationFee: e.target.value })} />
          </div>
          <div>
            <label className="label">Slot duration (min)</label>
            <input type="number" className="input" value={doctor.slotDurationMinutes} onChange={(e) => setDoctor({ ...doctor, slotDurationMinutes: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-3">Working Hours</h2>
        <div className="space-y-2">
          {DAYS.map((label, dayOfWeek) => {
            const wh = doctor.workingHours.find((w) => w.dayOfWeek === dayOfWeek);
            return (
              <div key={dayOfWeek} className="flex items-center gap-3">
                <label className="flex items-center gap-2 w-24">
                  <input type="checkbox" checked={Boolean(wh)} onChange={() => toggleDay(dayOfWeek)} />
                  <span className="text-sm">{label}</span>
                </label>
                {wh && (
                  <>
                    <input type="time" className="input max-w-[120px]" value={wh.startTime} onChange={(e) => updateDayTime(dayOfWeek, 'startTime', e.target.value)} />
                    <span className="text-gray-400 text-sm">to</span>
                    <input type="time" className="input max-w-[120px]" value={wh.endTime} onChange={(e) => updateDayTime(dayOfWeek, 'endTime', e.target.value)} />
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <button type="submit" disabled={saving} className="btn-primary">
        {saving ? 'Saving...' : 'Save changes'}
      </button>
    </form>
  );
};

export default DoctorProfile;
