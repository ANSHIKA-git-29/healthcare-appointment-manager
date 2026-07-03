import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';

const DoctorLeaveManager = () => {
  const { id } = useParams();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [leaveDate, setLeaveDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.getDoctor(id);
      setDoctor(data.data.doctor);
    } catch {
      toast.error('Could not load doctor');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAddLeave = async (e) => {
    e.preventDefault();
    if (!leaveDate) return;
    setSubmitting(true);
    try {
      const { data } = await adminApi.addLeave(id, { date: leaveDate, reason: leaveReason });
      toast.success(
        data.data.cancelledAppointments > 0
          ? `Leave recorded. ${data.data.cancelledAppointments} affected patient(s) notified by email.`
          : 'Leave recorded.'
      );
      setLeaveDate('');
      setLeaveReason('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add leave');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveLeave = async (date) => {
    try {
      await adminApi.removeLeave(id, date);
      toast.success('Leave removed');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove leave');
    }
  };

  if (loading) return <Spinner />;
  if (!doctor) return <p className="text-gray-500">Doctor not found.</p>;

  return (
    <div className="max-w-xl space-y-6">
      <Link to="/admin/doctors" className="text-sm text-brand-700">&larr; Back to doctors</Link>

      <div className="card">
        <h1 className="text-xl font-bold text-gray-800">{doctor.user?.name}</h1>
        <p className="text-brand-700 text-sm font-medium">{doctor.specialisation}</p>
        <p className="text-sm text-gray-500 mt-1">{doctor.user?.email}</p>
        <p className="text-sm text-gray-500">Slot duration: {doctor.slotDurationMinutes} min</p>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-3">Mark Leave</h2>
        <p className="text-sm text-gray-500 mb-3">
          Marking a leave day automatically cancels any existing bookings on that date and emails affected patients.
        </p>
        <form onSubmit={handleAddLeave} className="flex flex-col sm:flex-row gap-3">
          <input type="date" required className="input" value={leaveDate} onChange={(e) => setLeaveDate(e.target.value)} />
          <input placeholder="Reason (optional)" className="input" value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} />
          <button type="submit" disabled={submitting} className="btn-primary shrink-0">
            {submitting ? 'Saving...' : 'Add Leave'}
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-3">Upcoming Leave Days</h2>
        {doctor.leaves.length === 0 ? (
          <p className="text-sm text-gray-500">No leave days recorded.</p>
        ) : (
          <ul className="space-y-2">
            {doctor.leaves.map((l) => (
              <li key={l.date} className="flex items-center justify-between text-sm border border-gray-100 rounded-lg p-2">
                <span>{l.date} {l.reason && <span className="text-gray-400">- {l.reason}</span>}</span>
                <button onClick={() => handleRemoveLeave(l.date)} className="text-red-600 text-xs underline">Remove</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default DoctorLeaveManager;
