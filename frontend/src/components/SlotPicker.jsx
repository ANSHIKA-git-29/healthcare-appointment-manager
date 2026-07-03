import React, { useEffect, useState } from 'react';
import { doctorApi } from '../api/endpoints';
import Spinner from './Spinner';
import toast from 'react-hot-toast';

// Renders a date picker (next 14 days) + a grid of available time slots for
// the chosen doctor, fetched fresh from the backend so it always reflects
// real-time availability (accounts for other patients' concurrent bookings).
const SlotPicker = ({ doctorId, onSelectSlot }) => {
  const today = new Date();
  const dateOptions = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });

  const [selectedDate, setSelectedDate] = useState(dateOptions[0]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!doctorId || !selectedDate) return;
    setLoading(true);
    doctorApi
      .getSlots(doctorId, selectedDate)
      .then(({ data }) => setSlots(data.data.slots))
      .catch(() => toast.error('Could not load slots'))
      .finally(() => setLoading(false));
  }, [doctorId, selectedDate]);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        {dateOptions.map((d) => {
          const dateObj = new Date(`${d}T00:00:00`);
          const isSelected = d === selectedDate;
          return (
            <button
              key={d}
              onClick={() => setSelectedDate(d)}
              className={`flex-shrink-0 flex flex-col items-center rounded-lg px-3 py-2 border text-sm ${
                isSelected ? 'bg-brand-700 text-white border-brand-700' : 'bg-white border-gray-200 hover:border-brand-400'
              }`}
            >
              <span className="text-xs opacity-80">{dateObj.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              <span className="font-semibold">{dateObj.getDate()}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <Spinner label="Loading slots..." />
      ) : slots.length === 0 ? (
        <p className="text-sm text-gray-500 py-6 text-center">No available slots on this date. Try another day.</p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {slots.map((s) => (
            <button
              key={s.start}
              onClick={() => onSelectSlot(s)}
              className="rounded-lg border border-gray-200 py-2 text-sm hover:bg-brand-50 hover:border-brand-500 transition"
            >
              {new Date(s.start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default SlotPicker;
