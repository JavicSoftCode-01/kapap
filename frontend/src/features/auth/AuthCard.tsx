import React, { useState } from 'react';
import { LogIn, UserPlus } from 'lucide-react';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import './AuthCard.css';

export const AuthCard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');

  return (
    <div className="auth-card-container">
      {/* Brand Header on Mobile/Top */}
      <div className="auth-card-brand">
        <div className="brand-logo-icon">K</div>
        <div className="brand-logo-name">
          <span>KAPACK</span>
          <span className="brand-badge-mini">POS & ACADEMY</span>
        </div>
      </div>

      {/* Segmented Tab Switcher */}
      <div className="auth-tab-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'login'}
          className={`auth-tab-btn ${activeTab === 'login' ? 'auth-tab-btn--active' : ''}`}
          onClick={() => setActiveTab('login')}
        >
          <LogIn size={16} />
          <span>Iniciar Sesión</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'register'}
          className={`auth-tab-btn ${activeTab === 'register' ? 'auth-tab-btn--active' : ''}`}
          onClick={() => setActiveTab('register')}
        >
          <UserPlus size={16} />
          <span>Registrarse</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="auth-tab-content">
        {activeTab === 'login' ? (
          <LoginForm onSwitchToRegister={() => setActiveTab('register')} />
        ) : (
          <RegisterForm onSwitchToLogin={() => setActiveTab('login')} />
        )}
      </div>
    </div>
  );
};
