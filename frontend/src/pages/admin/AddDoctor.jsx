import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/endpoints';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const AddDoctor = () => {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    specialisation: '',
    qualifications: '',
    experienceYears: 0,
    consultationFee: 0,
    slotDurationMinutes: 15,
  });
  const [workingHours, setWorkingHours] = useState([
    { dayOfWeek: 1, startTime: '09:00', endTime: '17:00' },
    { dayOfWeek: 2, startTime: '09:00', endTime: '17:00' },
    { dayOfWeek: 3, startTime: '09:00', endTime: '17:00' },
    { dayOfWeek: 4, startTime: '09:00', endTime: '17:00' },
    { dayOfWeek: 5, startTime: '09:00', endTime: '17:00' },
  ]);

  const toggleDay = (dayOfWeek) => {
    setWorkingHours((prev) => {
      const exists = prev.find((wh) => wh.dayOfWeek === dayOfWeek);
      return exists
        ? prev.filter((wh) => wh.dayOfWeek !== dayOfWeek)
        : [...prev, { dayOfWeek, startTime: '09:00', endTime: '17:00' }];
    });
  };

  const updateDayTime = (dayOfWeek, field, value) => {
    setWorkingHours((prev) => prev.map((wh) => (wh.dayOfWeek === dayOfWeek ? { ...wh, [field]: value } : wh)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createDoctor({ ...form, workingHours });
      toast.success('Doctor created');
      navigate('/admin/doctors');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create doctor');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Add Doctor</h1>

      <div className="card space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Full name</label>
            <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Email</label>
            <input type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Temporary password</label>
            <input type="password" required minLength={6} className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label">Specialisation</label>
          <input required className="input" value={form.specialisation} onChange={(e) => setForm({ ...form, specialisation: e.target.value })} />
        </div>
        <div>
          <label className="label">Qualifications</label>
          <input className="input" value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Experience (yrs)</label>
            <input type="number" className="input" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
          </div>
          <div>
            <label className="label">Fee (₹)</label>
            <input type="number" className="input" value={form.consultationFee} onChange={(e) => setForm({ ...form, consultationFee: e.target.value })} />
          </div>
          <div>
            <label className="label">Slot duration (min)</label>
            <input type="number" required className="input" value={form.slotDurationMinutes} onChange={(e) => setForm({ ...form, slotDurationMinutes: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-3">Working Hours</h2>
        <div className="space-y-2">
          {DAYS.map((label, dayOfWeek) => {
            const wh = workingHours.find((w) => w.dayOfWeek === dayOfWeek);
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
        {saving ? 'Creating...' : 'Create Doctor'}
      </button>
    </form>
  );
};

export default AddDoctor;
