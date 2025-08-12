// Fetch API reference from backend
// DRTW: Uses backend /api/reference endpoint, strictly typed
import { JamfApiCollection } from '../../../types/jamfApiCollection';

export async function fetchApiReference(): Promise<JamfApiCollection | null> {
  try {
    const res = await fetch('/api/reference');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
