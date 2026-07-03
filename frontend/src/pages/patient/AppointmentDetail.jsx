import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { patientApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';

const AppointmentDetail = () => {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    patientApi
      .getMyAppointment(id)
      .then(({ data }) => setAppointment(data.data.appointment))
      .catch(() => toast.error('Could not load appointment'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner />;
  if (!appointment) return <p className="text-gray-500">Appointment not found.</p>;

  return (
    <div className="max-w-2xl space-y-4">
      <Link to="/patient/appointments" className="text-sm text-brand-700">&larr; Back to appointments</Link>

      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-xl font-bold text-gray-800">Appointment with {appointment.doctor?.user?.name}</h1>
          <StatusBadge value={appointment.status} />
        </div>
        <p className="text-sm text-gray-500">{appointment.doctor?.specialisation}</p>
        <p className="text-sm text-gray-500 mt-1">
          {new Date(appointment.slotStart).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })}
        </p>
      </div>

      {appointment.symptoms && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-2">Symptoms you reported</h2>
          <p className="text-sm text-gray-600">{appointment.symptoms}</p>
        </div>
      )}

      {appointment.aiPreVisitSummary?.urgency && (
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <h2 className="font-semibold text-gray-800">Pre-visit AI Summary</h2>
            <StatusBadge value={appointment.aiPreVisitSummary.urgency} />
            {appointment.aiPreVisitSummary.failed && (
              <span className="text-xs text-amber-600">(fallback used)</span>
            )}
          </div>
          <p className="text-sm text-gray-600 mb-2"><strong>Chief complaint:</strong> {appointment.aiPreVisitSummary.chiefComplaint}</p>
          {appointment.aiPreVisitSummary.suggestedQuestions?.length > 0 && (
            <>
              <p className="text-sm font-medium text-gray-700 mb-1">Suggested questions for your doctor:</p>
              <ul className="list-disc list-inside text-sm text-gray-600">
                {appointment.aiPreVisitSummary.suggestedQuestions.map((q, i) => <li key={i}>{q}</li>)}
              </ul>
            </>
          )}
        </div>
      )}

      {appointment.status === 'completed' && (
        <>
          {appointment.diagnosis && (
            <div className="card">
              <h2 className="font-semibold text-gray-800 mb-2">Diagnosis</h2>
              <p className="text-sm text-gray-600">{appointment.diagnosis}</p>
            </div>
          )}

          {appointment.prescription?.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-gray-800 mb-3">Prescription</h2>
              <div className="space-y-2">
                {appointment.prescription.map((p, i) => (
                  <div key={i} className="border border-gray-100 rounded-lg p-3 text-sm">
                    <p className="font-medium text-gray-800">{p.medicineName} {p.dosage}</p>
                    <p className="text-gray-500">{p.frequencyPerDay}x/day for {p.durationDays} days {p.instructions ? `- ${p.instructions}` : ''}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {appointment.aiPostVisitSummary?.text && (
            <div className="card">
              <div className="flex items-center gap-2 mb-2">
                <h2 className="font-semibold text-gray-800">Your Visit Summary</h2>
                {appointment.aiPostVisitSummary.failed && <span className="text-xs text-amber-600">(fallback used)</span>}
              </div>
              <p className="text-sm text-gray-600 mb-2">{appointment.aiPostVisitSummary.text}</p>
              <p className="text-sm text-gray-700 font-medium mt-3">Medication Schedule</p>
              <p className="text-sm text-gray-600 mb-2">{appointment.aiPostVisitSummary.medicationSchedule}</p>
              <p className="text-sm text-gray-700 font-medium mt-3">Follow-up Steps</p>
              <p className="text-sm text-gray-600">{appointment.aiPostVisitSummary.followUpSteps}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AppointmentDetail;
