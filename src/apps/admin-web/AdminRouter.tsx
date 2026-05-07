import React from 'react';
import AdminApp from './AdminApp';

/**
 * AdminRouter — simple wrapper; hash-based routing is handled
 * inside AdminApp via the adminStore.
 */
export const AdminRouter: React.FC = () => {
  return <AdminApp />;
};
