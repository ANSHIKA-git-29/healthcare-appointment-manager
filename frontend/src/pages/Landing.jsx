import React from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  BrainCircuit,
  BellRing,
  ShieldCheck,
} from "lucide-react";
import Navbar from "../components/Navbar";

const Feature = ({ icon, title, desc }) => (
  <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-2 transition-all duration-300 p-6">
    <div className="w-14 h-14 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 text-white flex items-center justify-center mb-4">
      {icon}
    </div>

    <h3 className="font-bold text-lg mb-2">
      {title}
    </h3>

    <p className="text-gray-500 text-sm">
      {desc}
    </p>
  </div>
);

const Landing = () => {
  return (
    <div className="min-h-screen bg-slate-50">

      <Navbar />

      {/* Hero */}

      <section className="max-w-7xl mx-auto px-6 py-20">

        <div className="grid lg:grid-cols-2 gap-14 items-center">

          {/* Left */}

          <div>

            <span className="bg-teal-100 text-teal-700 px-4 py-2 rounded-full text-sm font-semibold">

              AI Powered Healthcare Platform

            </span>

            <h1 className="text-5xl font-extrabold mt-6 leading-tight text-gray-900">

              Healthcare Appointment
              <br />

              & Follow-up Manager

            </h1>

            <p className="mt-6 text-lg text-gray-600 leading-8">

              Book appointments with doctors, receive AI-generated
              symptom summaries, manage prescriptions,
              medication reminders and follow-ups from one smart platform.

            </p>

            <div className="flex gap-4 mt-10">

              <Link
                to="/register"
                className="px-7 py-4 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-500 text-white shadow-xl hover:scale-105 transition"
              >
                Get Started
              </Link>

              <Link
                to="/login"
                className="px-7 py-4 rounded-xl border border-gray-300 hover:bg-white transition"
              >
                Login
              </Link>

            </div>

          </div>

          {/* Right */}

          <div className="bg-gradient-to-br from-teal-600 to-cyan-500 rounded-3xl text-white p-10 shadow-2xl">

            <h2 className="text-3xl font-bold mb-6">

              Why Choose Our Platform?

            </h2>

            <ul className="space-y-5 text-lg">

              <li>✔ Smart Appointment Scheduling</li>

              <li>✔ AI Symptom Analysis</li>

              <li>✔ Secure Patient Records</li>

              <li>✔ Medication Reminders</li>

              <li>✔ Google Calendar Integration</li>

              <li>✔ Email Notifications</li>

            </ul>

          </div>

        </div>

      </section>

      {/* Features */}

      <section className="max-w-7xl mx-auto px-6 pb-20">

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">

          <Feature
            icon={<CalendarCheck />}
            title="Appointments"
            desc="Book and manage appointments in seconds."
          />

          <Feature
            icon={<BrainCircuit />}
            title="AI Summary"
            desc="Generate smart patient summaries before and after consultation."
          />

          <Feature
            icon={<BellRing />}
            title="Reminders"
            desc="Automated appointment and medication reminders."
          />

          <Feature
            icon={<ShieldCheck />}
            title="Secure"
            desc="Protected patient data with authentication and role-based access."
          />

        </div>

      </section>

    </div>
  );
};

export default Landing;