import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Hospital } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const roleHome = {
  admin: "/admin",
  doctor: "/doctor",
  patient: "/patient",
};

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const user = await login(form);
      toast.success(`Welcome back, ${user.name}`);
      navigate(roleHome[user.role] || "/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-cyan-50 to-teal-100 grid lg:grid-cols-2">

      {/* Left Side */}

      <div className="hidden lg:flex flex-col justify-center px-20 bg-gradient-to-br from-teal-700 to-cyan-600 text-white">

        <div className="flex justify-start mb-8">
          <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center shadow-xl">
            <Hospital className="w-8 h-8 text-teal-600" />
          </div>
        </div>

        <h1 className="text-5xl font-extrabold leading-tight">
          Healthcare Appointment
          <br />
          Manager
        </h1>

        <p className="mt-8 text-lg opacity-90 leading-8">
          Smart Healthcare Platform powered by AI for doctors,
          patients and administrators.
        </p>

        <div className="mt-12 space-y-5 text-lg">

          <div>✔ AI Symptom Summary</div>

          <div>✔ Smart Appointment Booking</div>

          <div>✔ Medication Reminders</div>

          <div>✔ Secure Patient Records</div>

          <div>✔ Email Notifications</div>

        </div>

      </div>

      {/* Right Side */}

      <div className="flex items-center justify-center p-8">

        <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl hover:shadow-[0_20px_60px_rgba(0,0,0,0.15)] transition-all duration-300 p-10">

          <div className="flex justify-center mb-6">

            <div className="w-16 h-16 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-500 flex items-center justify-center shadow-lg">

              <Hospital className="w-8 h-8 text-white" />

            </div>

          </div>

          <h2 className="text-4xl font-bold text-gray-900 text-center">
            Welcome Back
          </h2>

          <p className="text-gray-500 text-center mt-3 mb-8">
            Securely access your healthcare dashboard.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>

              <label className="label">Email</label>

              <input
                type="email"
                required
                className="input transition-all duration-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                value={form.email}
                onChange={(e) =>
                  setForm({
                    ...form,
                    email: e.target.value,
                  })
                }
                placeholder="Enter your email"
              />

            </div>

            <div>

              <label className="label">Password</label>

              <input
                type="password"
                required
                className="input transition-all duration-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                value={form.password}
                onChange={(e) =>
                  setForm({
                    ...form,
                    password: e.target.value,
                  })
                }
                placeholder="Enter your password"
              />

            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl py-3 bg-gradient-to-r from-teal-600 to-cyan-500 text-white font-semibold shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>

          </form>

          <div className="text-center mt-8">

            <p className="text-gray-500">

              New patient?{" "}

              <Link
                to="/register"
                className="text-teal-600 font-semibold hover:underline"
              >
                Create Account
              </Link>

            </p>

            <p className="text-xs text-gray-400 mt-6">
              Powered by AI • Secure • Fast • Reliable
            </p>

          </div>

        </div>

      </div>

    </div>
  );
};

export default Login;