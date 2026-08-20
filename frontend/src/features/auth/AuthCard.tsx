import React, { useRef, useLayoutEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LogIn, UserPlus } from 'lucide-react';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { SEC_ROUTES } from '../../utils/routeSecurity';
import './AuthCard.css';

export const AuthCard: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isRegister =
    location.pathname === SEC_ROUTES.REGISTER ||
    location.pathname.includes('registrarse') ||
    location.pathname.includes('register') ||
    location.pathname.includes('crear-cuenta');
  const activeTab = isRegister ? 'register' : 'login';

  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    if (contentRef.current) {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setHeight(entry.contentRect.height);
        }
      });
      observer.observe(contentRef.current);
      return () => observer.disconnect();
    }
  }, [activeTab]);

  const handleSwitchTab = (tab: 'login' | 'register') => {
    if (tab === 'register') {
      navigate(SEC_ROUTES.REGISTER);
    } else {
      navigate(SEC_ROUTES.LOGIN);
    }
  };

  return (
    <div className="auth-card-container">
      {/* Brand Header on Mobile/Top */}
      <div className="auth-card-brand">
        <div className="brand-logo-icon">
          <img src="/favicon.svg" alt="KAPAP Logo" className="brand-logo-svg" width="70" height="70" />
        </div>
        <div className="brand-logo-name">
          <span>KAPAP</span>
          <span className="brand-badge-mini">POS & ACADEMY</span>
        </div>
      </div>

      {/* Segmented Tab Switcher with Route URL synchronization */}
      <div className="auth-tab-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'login'}
          className={`auth-tab-btn ${activeTab === 'login' ? 'auth-tab-btn--active' : ''}`}
          onClick={() => handleSwitchTab('login')}
        >
          <LogIn size={20} />
          <span>Iniciar Sesión</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'register'}
          className={`auth-tab-btn ${activeTab === 'register' ? 'auth-tab-btn--active' : ''}`}
          onClick={() => handleSwitchTab('register')}
        >
          <UserPlus size={20} />
          <span>Registrarse</span>
        </button>
      </div>

      {/* Animated Height Container & Tab Crossfade */}
      <div
        className="auth-tab-content-wrapper"
        style={{ height: height ? `${height}px` : 'auto' }}
      >
        <div ref={contentRef} className="auth-tab-content-inner" key={activeTab}>
          {activeTab === 'login' ? (
            <LoginForm onSwitchToRegister={() => handleSwitchTab('register')} />
          ) : (
            <RegisterForm onSwitchToLogin={() => handleSwitchTab('login')} />
          )}
        </div>
      </div>
    </div>
  );
};
