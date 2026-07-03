import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { doctorApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';

const FindDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specialisation, setSpecialisation] = useState('');

  const load = async (params = {}) => {
    setLoading(true);
    try {
      const { data } = await doctorApi.search(params);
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

  const handleSearch = (e) => {
    e.preventDefault();
    load({ search: search || undefined, specialisation: specialisation || undefined });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-4">Find a Doctor</h1>
      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          className="input"
          placeholder="Search by name or specialisation"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <input
          className="input sm:max-w-xs"
          placeholder="Specialisation (e.g. Cardiology)"
          value={specialisation}
          onChange={(e) => setSpecialisation(e.target.value)}
        />
        <button className="btn-primary shrink-0" type="submit">Search</button>
      </form>

      {loading ? (
        <Spinner />
      ) : doctors.length === 0 ? (
        <p className="text-gray-500">No doctors found.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((d) => (
            <Link to={`/patient/doctors/${d._id}`} key={d._id} className="card hover:shadow-md transition block">
              <h3 className="font-semibold text-gray-800">{d.user?.name}</h3>
              <p className="text-brand-700 text-sm font-medium">{d.specialisation}</p>
              <p className="text-xs text-gray-500 mt-2">{d.experienceYears || 0} yrs experience</p>
              {d.consultationFee ? <p className="text-xs text-gray-500">Fee: ₹{d.consultationFee}</p> : null}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default FindDoctors;
