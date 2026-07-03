import React from 'react';

const STYLES = {
  held: 'bg-yellow-100 text-yellow-800',
  booked: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  no_show: 'bg-gray-100 text-gray-700',
  Low: 'bg-green-100 text-green-800',
  Medium: 'bg-yellow-100 text-yellow-800',
  High: 'bg-red-100 text-red-800',
};

const StatusBadge = ({ value }) => (
  <span className={`badge ${STYLES[value] || 'bg-gray-100 text-gray-700'} capitalize`}>{String(value).replace('_', ' ')}</span>
);

export default StatusBadge;
