import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { patientApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';

const MyAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await patientApi.myAppointments(filter ? { status: filter } : {});
      setAppointments(data.data.appointments);
    } catch {
      toast.error('Could not load appointments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const handleCancel = async (id) => {
    if (!confirm('Cancel this appointment?')) return;
    try {
      await patientApi.cancelAppointment(id, { reason: 'Cancelled by patient via dashboard' });
      toast.success('Appointment cancelled');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-800">My Appointments</h1>
        <select className="input max-w-[180px]" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="booked">Booked</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : appointments.length === 0 ? (
        <p className="text-gray-500">No appointments yet. <Link to="/patient" className="text-brand-700">Find a doctor</Link>.</p>
      ) : (
        <div className="space-y-3">
          {appointments.map((a) => (
            <div key={a._id} className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="font-semibold text-gray-800">{a.doctor?.user?.name} <span className="text-sm text-gray-500 font-normal">({a.doctor?.specialisation})</span></p>
                <p className="text-sm text-gray-500">{new Date(a.slotStart).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge value={a.status} />
                <Link to={`/patient/appointments/${a._id}`} className="btn-secondary">View</Link>
                {a.status === 'booked' && (
                  <button className="btn-danger" onClick={() => handleCancel(a._id)}>Cancel</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyAppointments;
