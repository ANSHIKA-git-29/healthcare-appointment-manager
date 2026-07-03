import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { doctorApi, patientApi } from '../../api/endpoints';
import Spinner from '../../components/Spinner';
import SlotPicker from '../../components/SlotPicker';

const STEP = { PICK_SLOT: 'pick_slot', SYMPTOMS: 'symptoms' };

const DoctorDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(STEP.PICK_SLOT);
  const [heldAppointment, setHeldAppointment] = useState(null);
  const [holdMinutes, setHoldMinutes] = useState(5);
  const [symptoms, setSymptoms] = useState('');
  const [onsetDays, setOnsetDays] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    doctorApi
      .getById(id)
      .then(({ data }) => setDoctor(data.data.doctor))
      .catch(() => toast.error('Could not load doctor'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSelectSlot = async (slot) => {
    try {
      const { data } = await patientApi.holdSlot({ doctorId: id, slotStart: slot.start });
      setHeldAppointment(data.data.appointment);
      setHoldMinutes(data.data.holdExpiresInMinutes);
      setStep(STEP.SYMPTOMS);
      toast.success(`Slot held for ${data.data.holdExpiresInMinutes} minutes. Please fill the symptom form.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not hold this slot');
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await patientApi.confirmBooking(heldAppointment._id, {
        symptoms,
        symptomOnsetDays: onsetDays ? Number(onsetDays) : undefined,
      });
      toast.success('Appointment confirmed! Check your email for details.');
      navigate('/patient/appointments');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not confirm booking');
      if (err.response?.status === 410) {
        setStep(STEP.PICK_SLOT);
        setHeldAppointment(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner />;
  if (!doctor) return <p className="text-gray-500">Doctor not found.</p>;

  return (
    <div className="max-w-2xl">
      <div className="card mb-6">
        <h1 className="text-xl font-bold text-gray-800">{doctor.user?.name}</h1>
        <p className="text-brand-700 font-medium">{doctor.specialisation}</p>
        {doctor.qualifications && <p className="text-sm text-gray-500 mt-1">{doctor.qualifications}</p>}
        {doctor.bio && <p className="text-sm text-gray-600 mt-3">{doctor.bio}</p>}
        <div className="flex gap-4 mt-3 text-sm text-gray-500">
          <span>{doctor.experienceYears || 0} yrs experience</span>
          <span>Slot: {doctor.slotDurationMinutes} min</span>
          {doctor.consultationFee ? <span>Fee: ₹{doctor.consultationFee}</span> : null}
        </div>
      </div>

      {step === STEP.PICK_SLOT && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-4">Select a slot</h2>
          <SlotPicker doctorId={id} onSelectSlot={handleSelectSlot} />
        </div>
      )}

      {step === STEP.SYMPTOMS && heldAppointment && (
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-1">Tell us about your symptoms</h2>
          <p className="text-sm text-gray-500 mb-4">
            Slot held: <strong>{new Date(heldAppointment.slotStart).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</strong>{' '}
            - please complete this form within {holdMinutes} minutes or the slot will be released.
          </p>
          <form onSubmit={handleConfirm} className="space-y-4">
            <div>
              <label className="label">Describe your symptoms</label>
              <textarea
                required
                rows={4}
                className="input"
                placeholder="e.g. Persistent headache and mild fever for the last 2 days..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
              />
            </div>
            <div>
              <label className="label">How many days have you had these symptoms? (optional)</label>
              <input
                type="number"
                min={0}
                className="input"
                value={onsetDays}
                onChange={(e) => setOnsetDays(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Confirming...' : 'Confirm Appointment'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setStep(STEP.PICK_SLOT);
                  setHeldAppointment(null);
                }}
              >
                Choose a different slot
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default DoctorDetail;
