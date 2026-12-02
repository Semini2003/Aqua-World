const BASE_URL = 'http://localhost:8080/api/admin';

// Sends a request to the admin API with the admin token.
// Throws an Error with a readable message. error.auth is true when the
// token is missing, expired or not an admin token.
export async function adminFetch(token, path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    // some responses have no body
  }

  if (response.status === 401 || response.status === 403) {
    const error = new Error(
      data?.message || 'Your admin session has expired. Please log in again.'
    );
    error.auth = true;
    throw error;
  }

  if (!response.ok) {
    throw new Error(data?.message || 'Something went wrong. Please try again.');
  }

  return data;
}

export function money(value) {
  return `Rs. ${Number(value || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED'];

export function labelFor(value) {
  if (!value) return '-';
  return value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
}
