import { createContext, useContext, useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import type { SQLiteDatabase } from '../db/database';
import { openGymRatsDatabase } from '../db/database';
import { createLocalUser } from '../db/repositories/userRepository';

export const LOCAL_USER_ID = '00000000-0000-4000-8000-000000000099';

interface DatabaseContextValue {
  database: SQLiteDatabase | null;
  isReady: boolean;
  error: string | null;
}

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

export function DatabaseProvider({ children }: PropsWithChildren) {
  const [database, setDatabase] = useState<SQLiteDatabase | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function initialize(): Promise<void> {
      try {
        const openedDatabase = await openGymRatsDatabase();
        await createLocalUser(openedDatabase, {
          id: LOCAL_USER_ID,
          name: '',
          email: null,
          weightKg: null,
          heightCm: null,
        });
        if (active) {
          setDatabase(openedDatabase);
        }
      } catch (cause) {
        if (active) {
          const message = cause instanceof Error ? cause.message : String(cause);
          console.error('Database initialization failed:', cause);
          setError(`No se pudo abrir la base de datos local. ${message}`);
        }
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, []);

  return (
    <DatabaseContext.Provider value={{ database, isReady: database !== null, error }}>
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase(): DatabaseContextValue {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabase debe usarse dentro de DatabaseProvider.');
  }
  return context;
}
