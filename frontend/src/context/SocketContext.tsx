import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { getAccessToken } from '../api/client';
import { useAuth } from './AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = API_URL.replace(/\/api\/?$/, '');

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
}

const SocketContext = createContext<SocketContextValue>({ socket: null, connected: false });

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!user) {
      setSocket(null);
      setConnected(false);
      return;
    }

    const token = getAccessToken();
    if (!token) return;

    const instance = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    instance.on('connect', () => setConnected(true));
    instance.on('disconnect', () => setConnected(false));

    instance.on('inventory:low_stock', (ing: { name?: string; stock?: number; unit?: string }) => {
      if (user.role === 'owner' || user.role === 'manager' || user.role === 'chef') {
        toast.error(`Low stock: ${ing.name} (${Number(ing.stock ?? 0).toFixed(1)} ${ing.unit ?? ''})`, {
          id: `low-${ing.name}`,
        });
      }
    });

    instance.on('service_request:created', (req: { type?: string; table?: { label?: string } }) => {
      if (user.role === 'waiter' || user.role === 'manager' || user.role === 'owner') {
        toast(`${req.table?.label ?? 'Table'} requested ${req.type}`, { icon: '🔔' });
      }
    });

    setSocket(instance);

    return () => {
      instance.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>{children}</SocketContext.Provider>
  );
};

export const useSocket = (): SocketContextValue => useContext(SocketContext);
