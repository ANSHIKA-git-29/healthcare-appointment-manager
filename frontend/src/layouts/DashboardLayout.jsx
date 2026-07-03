import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Stethoscope,
  Users,
  CalendarDays,
  LogOut,
} from "lucide-react";
import Navbar from "../components/Navbar";

const getIcon = (label) => {
  switch (label.toLowerCase()) {
    case "dashboard":
      return <LayoutDashboard size={18} />;
    case "doctors":
      return <Stethoscope size={18} />;
    case "patients":
      return <Users size={18} />;
    case "appointments":
      return <CalendarDays size={18} />;
    case "logout":
      return <LogOut size={18} />;
    default:
      return null;
  }
};

const DashboardLayout = ({ links }) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <div className="flex flex-1 max-w-7xl mx-auto w-full">

        {/* Sidebar */}

        <aside className="hidden md:flex w-64 flex-col bg-white border-r shadow-sm p-5">

          <div className="mb-8">

            <h2 className="text-2xl font-bold text-teal-700">
              🏥 Clinic Manager
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Healthcare Dashboard
            </p>

          </div>

          <nav className="flex flex-col gap-2">

            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
              className={({ isActive }) =>
  `group flex items-center gap-3 rounded-xl px-4 py-3 font-medium transition-all duration-300 ease-in-out transform ${
    isActive
      ? "bg-gradient-to-r from-teal-600 to-cyan-500 text-white shadow-lg scale-105"
      : "text-gray-600 hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50 hover:text-teal-700 hover:translate-x-2 hover:shadow-md hover:scale-[1.02]"
  }`
}
              >
                <span className="transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
  {getIcon(l.label)}
</span>
                {l.label}
              </NavLink>
            ))}

          </nav>

          <div className="mt-auto">

            <div className="rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-500 text-white p-4 shadow-lg transition-all duration-300 hover:scale-105 hover:shadow-2xl cursor-pointer">

              <p className="font-semibold">
                Clinic Admin
              </p>

              <p className="text-sm opacity-90">
                Healthcare Appointment System
              </p>

            </div>

          </div>

        </aside>

        {/* Main Content */}

        <main className="flex-1 p-8">

          <Outlet />

        </main>

      </div>

    </div>
  );
};

export default DashboardLayout;