import React from 'react';
import { AuthLayout } from '../layouts/AuthLayout';
import { AuthCard } from '../features/auth/AuthCard';

export const Login: React.FC = () => {
  return (
    <AuthLayout>
      <AuthCard />
    </AuthLayout>
  );
};
