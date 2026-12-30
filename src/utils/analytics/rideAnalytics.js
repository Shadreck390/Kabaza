// src/utils/analytics/rideAnalytics.js
// Lightweight ride analytics — logs events locally (could also send to backend later).

const LOG_PREFIX = '[RideAnalytics]';
const MAX_EVENTS = 200;

const events = [];

/**
 * Log a ride-related event. Non-blocking — should never throw.
 * @param {string} eventName - e.g. 'ride_started', 'ride_completed'
 * @param {object} data - extra context (rideId, timestamp, etc.)
 */
export function logRideEvent(eventName, data = {}) {
  try {
    const entry = {
      event: eventName,
      ...data,
      timestamp: data.timestamp || Date.now(),
    };
    events.push(entry);
    if (events.length > MAX_EVENTS) events.shift();

    if (__DEV__) {
      console.log(`${LOG_PREFIX} ${eventName}`, data);
    }
    return entry;
  } catch (err) {
    return null;
  }
}

/**
 * Get recent events (for debugging or uploading later).
 */
export function getRideEvents() {
  return [...events];
}

/**
 * Clear stored events.
 */
export function clearRideEvents() {
  events.length = 0;
}

export default {
  logRideEvent,
  getRideEvents,
  clearRideEvents,
};
