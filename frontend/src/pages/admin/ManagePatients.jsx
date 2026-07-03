import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';

const ManagePatients = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .listPatients()
      .then(({ data }) => setPatients(data.data.patients))
      .catch(() => toast.error('Could not load patients'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-4">Patients</h1>
      {patients.length === 0 ? (
        <p className="text-gray-500">No patients registered yet.</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Phone</th>
                <th className="py-2 pr-4">Registered</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p._id} className="border-b border-gray-50">
                  <td className="py-2 pr-4">{p.user?.name}</td>
                  <td className="py-2 pr-4">{p.user?.email}</td>
                  <td className="py-2 pr-4">{p.user?.phone || '-'}</td>
                  <td className="py-2 pr-4">{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ManagePatients;
