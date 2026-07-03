import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';

const ManageDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.listDoctors();
      setDoctors(data.data.doctors);
    } catch {
      toast.error('Could not load doctors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDeactivate = async (id) => {
    if (!confirm('Deactivate this doctor? They will no longer be bookable.')) return;
    try {
      await adminApi.deactivateDoctor(id);
      toast.success('Doctor deactivated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not deactivate');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-800">Manage Doctors</h1>
        <Link to="/admin/doctors/new" className="btn-primary">+ Add Doctor</Link>
      </div>

      {loading ? (
        <Spinner />
      ) : doctors.length === 0 ? (
        <p className="text-gray-500">No doctors yet.</p>
      ) : (
        <div className="space-y-3">
          {doctors.map((d) => (
            <div key={d._id} className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="font-semibold text-gray-800">
                  {d.user?.name} {!d.isActive && <span className="badge bg-gray-100 text-gray-500 ml-2">inactive</span>}
                </p>
                <p className="text-sm text-brand-700">{d.specialisation}</p>
                <p className="text-xs text-gray-400">{d.user?.email}</p>
              </div>
              <div className="flex gap-2">
                <Link to={`/admin/doctors/${d._id}`} className="btn-secondary">Manage</Link>
                {d.isActive && (
                  <button className="btn-danger" onClick={() => handleDeactivate(d._id)}>Deactivate</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageDoctors;
