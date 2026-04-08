const BASE_URL = 'http://localhost:3000';

/**
 * Creates a new room on the backend.
 * @param {string} userName - The name of the user creating the room.
 * @returns {Promise<{code: string, user_id: string}>}
 */
export async function createRoom(userName) {
  const response = await fetch(`${BASE_URL}/rooms/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ user_name: userName }),
  });

  if (!response.ok) {
    throw new Error('Failed to create room');
  }

  return response.json();
}

/**
 * Uploads a scanned image to be processed by the backend.
 * @param {Blob} imageBlob - The image data as a Blob.
 * @returns {Promise<any>}
 */
export async function uploadScan(imageBlob) {
  const formData = new FormData();
  formData.append('image', imageBlob, 'scan.jpg');

  const response = await fetch(`${BASE_URL}/scan`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Failed to upload scan');
  }

  return response.json();
}

/**
 * Convenience method to get the websocket URL for a room.
 * @param {string} code - The room code.
 * @returns {string} 
 */
export function getWebSocketUrl(code) {
  // Convert http/https to ws/wss
  const wsUrl = BASE_URL.replace(/^http/, 'ws');
  return `${wsUrl}/ws/join/${code}`;
}
