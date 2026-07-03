import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { doctorApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';
import StatusBadge from '../../components/StatusBadge';

const emptyMed = () => ({ medicineName: '', dosage: '', frequencyPerDay: 1, durationDays: 3, instructions: '' });

const DoctorAppointmentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const [clinicalNotes, setClinicalNotes] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState([emptyMed()]);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await doctorApi.getMyAppointment(id);
      setAppointment(data.data.appointment);
    } catch {
      toast.error('Could not load appointment');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const { data } = await doctorApi.regenerateSummary(id);
      setAppointment(data.data.appointment);
      toast.success('Pre-visit summary regenerated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not regenerate summary');
    } finally {
      setRegenerating(false);
    }
  };

  const updateMed = (idx, field, value) => {
    setPrescription((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m)));
  };

  const handleSubmitVisit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const cleanPrescription = prescription
        .filter((m) => m.medicineName.trim())
        .map((m) => ({ ...m, frequencyPerDay: Number(m.frequencyPerDay), durationDays: Number(m.durationDays) }));
      const { data } = await doctorApi.submitVisit(id, { clinicalNotes, diagnosis, prescription: cleanPrescription });
      setAppointment(data.data.appointment);
      toast.success('Visit completed. Patient summary generated and reminders scheduled.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit visit');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner />;
  if (!appointment) return <p className="text-gray-500">Appointment not found.</p>;

  return (
    <div className="max-w-2xl space-y-4">
      <Link to="/doctor" className="text-sm text-brand-700">&larr; Back to dashboard</Link>

      <div className="card">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-xl font-bold text-gray-800">{appointment.patient?.user?.name}</h1>
          <StatusBadge value={appointment.status} />
        </div>
        <p className="text-sm text-gray-500">{appointment.patient?.user?.email} · {appointment.patient?.user?.phone}</p>
        <p className="text-sm text-gray-500 mt-1">
          {new Date(appointment.slotStart).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })}
        </p>
      </div>

      {appointment.symptoms && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-2">Patient-reported symptoms</h2>
          <p className="text-sm text-gray-600">{appointment.symptoms}</p>
          {appointment.symptomOnsetDays != null && (
            <p className="text-xs text-gray-400 mt-1">Onset: {appointment.symptomOnsetDays} day(s) ago</p>
          )}
        </div>
      )}

      {appointment.aiPreVisitSummary?.urgency && (
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-gray-800">AI Pre-Visit Summary</h2>
              <StatusBadge value={appointment.aiPreVisitSummary.urgency} />
              {appointment.aiPreVisitSummary.failed && <span className="text-xs text-amber-600">(fallback used)</span>}
            </div>
            <button onClick={handleRegenerate} disabled={regenerating} className="text-xs text-brand-700 underline">
              {regenerating ? 'Regenerating...' : 'Regenerate'}
            </button>
          </div>
          <p className="text-sm text-gray-600 mb-2"><strong>Chief complaint:</strong> {appointment.aiPreVisitSummary.chiefComplaint}</p>
          {appointment.aiPreVisitSummary.suggestedQuestions?.length > 0 && (
            <ul className="list-disc list-inside text-sm text-gray-600">
              {appointment.aiPreVisitSummary.suggestedQuestions.map((q, i) => <li key={i}>{q}</li>)}
            </ul>
          )}
        </div>
      )}

      {appointment.status === 'booked' && (
        <form onSubmit={handleSubmitVisit} className="card space-y-4">
          <h2 className="font-semibold text-gray-800">Complete Visit</h2>
          <div>
            <label className="label">Clinical notes</label>
            <textarea required rows={4} className="input" value={clinicalNotes} onChange={(e) => setClinicalNotes(e.target.value)} />
          </div>
          <div>
            <label className="label">Diagnosis</label>
            <input className="input" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
          </div>

          <div>
            <label className="label">Prescription</label>
            <div className="space-y-3">
              {prescription.map((m, i) => (
                <div key={i} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end border border-gray-100 rounded-lg p-3">
                  <input placeholder="Medicine" className="input col-span-2 sm:col-span-1" value={m.medicineName} onChange={(e) => updateMed(i, 'medicineName', e.target.value)} />
                  <input placeholder="Dosage e.g. 500mg" className="input" value={m.dosage} onChange={(e) => updateMed(i, 'dosage', e.target.value)} />
                  <input type="number" min={1} max={6} placeholder="Times/day" className="input" value={m.frequencyPerDay} onChange={(e) => updateMed(i, 'frequencyPerDay', e.target.value)} />
                  <input type="number" min={1} placeholder="Days" className="input" value={m.durationDays} onChange={(e) => updateMed(i, 'durationDays', e.target.value)} />
                  <input placeholder="Instructions" className="input" value={m.instructions} onChange={(e) => updateMed(i, 'instructions', e.target.value)} />
                </div>
              ))}
            </div>
            <button type="button" className="text-sm text-brand-700 mt-2 underline" onClick={() => setPrescription([...prescription, emptyMed()])}>
              + Add medicine
            </button>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Submitting...' : 'Complete Visit & Generate Summary'}
          </button>
        </form>
      )}

      {appointment.status === 'completed' && appointment.aiPostVisitSummary?.text && (
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <h2 className="font-semibold text-gray-800">Patient Summary (Generated)</h2>
            {appointment.aiPostVisitSummary.failed && <span className="text-xs text-amber-600">(fallback used)</span>}
          </div>
          <p className="text-sm text-gray-600">{appointment.aiPostVisitSummary.text}</p>
        </div>
      )}
    </div>
  );
};

export default DoctorAppointmentDetail;
