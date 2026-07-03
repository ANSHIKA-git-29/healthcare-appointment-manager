import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { doctorApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';

const DoctorDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('booked');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await doctorApi.myAppointments(filter ? { status: filter } : {});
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
        <p className="text-gray-500">No appointments found.</p>
      ) : (
        <div className="space-y-3">
          {appointments.map((a) => (
            <div key={a._id} className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="font-semibold text-gray-800">{a.patient?.user?.name}</p>
                <p className="text-sm text-gray-500">{new Date(a.slotStart).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                {a.aiPreVisitSummary?.urgency && (
                  <div className="mt-1">
                    <StatusBadge value={a.aiPreVisitSummary.urgency} />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge value={a.status} />
                <Link to={`/doctor/appointments/${a._id}`} className="btn-secondary">Open</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
