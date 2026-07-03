import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LogOut,
  Bell,
  UserCircle2,
  Hospital,
} from "lucide-react";

const roleHome = {
  admin: "/admin",
  doctor: "/doctor",
  patient: "/patient",
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-200 shadow-sm">

      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">

        {/* Logo */}

        <Link
          to={user ? roleHome[user.role] : "/"}
          className="flex items-center gap-3 group"
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-500 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition">
            <Hospital size={22} />
          </div>

          <div>
            <h1 className="font-bold text-xl text-gray-800">
              Clinic Manager
            </h1>

            <p className="text-xs text-gray-500 -mt-1">
              Healthcare Appointment System
            </p>
          </div>
        </Link>

        {/* Right */}

        <div className="flex items-center gap-5">

          {user ? (
            <>
              {/* Notification */}

              <button className="relative p-2 rounded-xl hover:bg-gray-100 transition">
                <Bell size={20} className="text-gray-600" />

                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              {/* User */}

              <div className="hidden md:flex items-center gap-3 bg-gray-50 px-4 py-2 rounded-xl">

                <UserCircle2
                  size={34}
                  className="text-teal-600"
                />

                <div>

                  <p className="font-semibold text-sm">
                    {user.name}
                  </p>

                  <span className="text-xs bg-teal-100 text-teal-700 px-2 py-1 rounded-full capitalize">
                    {user.role}
                  </span>

                </div>

              </div>

              {/* Logout */}

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl shadow-md hover:shadow-lg transition-all duration-300"
              >
                <LogOut size={18} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-5 py-2 rounded-xl border border-gray-300 hover:bg-gray-100 transition"
              >
                Login
              </Link>

              <Link
                to="/register"
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-500 text-white shadow-lg hover:shadow-xl hover:scale-105 transition"
              >
                Register
              </Link>
            </>
          )}
        </div>

      </div>

    </nav>
  );
};

export default Navbar;