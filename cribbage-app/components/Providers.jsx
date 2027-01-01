'use client';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import VersionNotification from '@/components/VersionNotification';

function AccountNotifications() {
  const { user } = useAuth();
  return user ? <VersionNotification key={user.getUsername()} /> : null;
}

export default function Providers({ children }) {
  return (
    <AuthProvider>
      <AccountNotifications />
      {children}
    </AuthProvider>
  );
}
