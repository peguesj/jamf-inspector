import React from 'react';
import type { JamfComputer } from '../../../../types/models';
import { fetchDevices } from '../../api/devices';
import { useAuth } from '../../context/AuthContext';

/**
 * DevicesController - Jamf Inspector Devices CRUD controller
 * @see /docs/PLANNING.md
 * @see react-app.standards.instructions.md
 * @see $DRTW principle
 */
const DevicesController: React.FC = () => {
  const { auth, isAuthenticated } = useAuth();
  const [devices, setDevices] = React.useState<JamfComputer[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isAuthenticated || !auth) {
      setError('Not authenticated');
      setLoading(false);
      return;
    }
    
    setLoading(true);
    fetchDevices(auth)
      .then((data: JamfComputer[]) => {
        setDevices(data);
        setError(null);
      })
      .catch((err: Error) => {
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [auth, isAuthenticated]);

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Devices</h2>
      {loading && <p>Loading...</p>}
      {error && <p className="text-red-500">Error: {error}</p>}
      {!loading && !error && (
        <div className="grid gap-4">
          {devices.map((device) => (
            <div key={device.id} className="border p-4 rounded">
              <h3 className="font-semibold">{device.name}</h3>
              <p>Serial: {device.serial_number}</p>
              <p>Asset Tag: {device.asset_tag || 'N/A'}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DevicesController;