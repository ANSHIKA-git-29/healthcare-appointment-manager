import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Stethoscope,
  Users,
  CalendarDays,
  Clock,
} from "lucide-react";
import { adminApi } from "../../api/endpoints";
import Spinner from "../../components/Spinner";

const StatCard = ({ icon, label, value, color }) => (
  <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 p-6 border border-gray-100">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-gray-500 text-sm">{label}</p>
        <h2 className="text-4xl font-bold mt-2">{value}</h2>
      </div>

      <div className={`${color} p-4 rounded-2xl text-white`}>
        {icon}
      </div>
    </div>
  </div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .dashboard()
      .then(({ data }) => setStats(data.data))
      .catch(() => toast.error("Could not load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-8">

      {/* Welcome Banner */}

      <div className="bg-gradient-to-r from-teal-600 to-cyan-500 rounded-3xl p-8 text-white shadow-lg">

        <h1 className="text-4xl font-bold">
          👋 Welcome Back, Clinic Admin
        </h1>

        <p className="mt-3 text-lg opacity-90">
          Manage doctors, patients and appointments efficiently from one dashboard.
        </p>

      </div>

      {/* Statistics */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">

        <StatCard
          label="Active Doctors"
          value={stats.doctorCount}
          color="bg-teal-500"
          icon={<Stethoscope size={30} />}
        />

        <StatCard
          label="Registered Patients"
          value={stats.patientCount}
          color="bg-blue-500"
          icon={<Users size={30} />}
        />

        <StatCard
          label="Upcoming Bookings"
          value={stats.appointmentCount}
          color="bg-purple-500"
          icon={<CalendarDays size={30} />}
        />

        <StatCard
          label="Today's Appointments"
          value={stats.todayCount}
          color="bg-orange-500"
          icon={<Clock size={30} />}
        />

      </div>

    </div>
  );
};

export default AdminDashboard;