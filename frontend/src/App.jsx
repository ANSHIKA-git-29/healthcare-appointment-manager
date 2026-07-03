import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import FindDoctors from './pages/patient/FindDoctors';
import DoctorDetail from './pages/patient/DoctorDetail';
import MyAppointments from './pages/patient/MyAppointments';
import AppointmentDetail from './pages/patient/AppointmentDetail';
import PatientProfile from './pages/patient/PatientProfile';

import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorAppointmentDetail from './pages/doctor/DoctorAppointmentDetail';
import DoctorProfile from './pages/doctor/DoctorProfile';

import AdminDashboard from './pages/admin/AdminDashboard';
import ManageDoctors from './pages/admin/ManageDoctors';
import AddDoctor from './pages/admin/AddDoctor';
import DoctorLeaveManager from './pages/admin/DoctorLeaveManager';
import ManagePatients from './pages/admin/ManagePatients';

const patientLinks = [
  { to: '/patient', label: 'Find Doctors', end: true },
  { to: '/patient/appointments', label: 'My Appointments' },
  { to: '/patient/profile', label: 'Profile' },
];
const doctorLinks = [
  { to: '/doctor', label: 'Appointments', end: true },
  { to: '/doctor/profile', label: 'Profile & Hours' },
];
const adminLinks = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/doctors', label: 'Doctors' },
  { to: '/admin/patients', label: 'Patients' },
];

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Patient */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <DashboardLayout links={patientLinks} />
          </ProtectedRoute>
        }
      >
        <Route path="/patient" element={<FindDoctors />} />
        <Route path="/patient/doctors/:id" element={<DoctorDetail />} />
        <Route path="/patient/appointments" element={<MyAppointments />} />
        <Route path="/patient/appointments/:id" element={<AppointmentDetail />} />
        <Route path="/patient/profile" element={<PatientProfile />} />
      </Route>

      {/* Doctor */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <DashboardLayout links={doctorLinks} />
          </ProtectedRoute>
        }
      >
        <Route path="/doctor" element={<DoctorDashboard />} />
        <Route path="/doctor/appointments/:id" element={<DoctorAppointmentDetail />} />
        <Route path="/doctor/profile" element={<DoctorProfile />} />
      </Route>

      {/* Admin */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout links={adminLinks} />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/doctors" element={<ManageDoctors />} />
        <Route path="/admin/doctors/new" element={<AddDoctor />} />
        <Route path="/admin/doctors/:id" element={<DoctorLeaveManager />} />
        <Route path="/admin/patients" element={<ManagePatients />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
