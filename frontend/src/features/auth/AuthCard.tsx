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

  const isRegister = location.pathname.includes('crear-cuenta') || location.pathname.includes('register');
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
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="46" height="46" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="auth-bg-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1a2540"/>
                <stop offset="100%" stopColor="#080e1c"/>
              </linearGradient>
              <linearGradient id="auth-k-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFAA55"/>
                <stop offset="100%" stopColor="#FF6B00"/>
              </linearGradient>
              <linearGradient id="auth-border-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FF8A33"/>
                <stop offset="100%" stopColor="#C04400"/>
              </linearGradient>
            </defs>
            {/* Hexagon fill */}
            <path d="M32 5 L57 19 V45 L32 59 L7 45 V19 Z" fill="url(#auth-bg-grad)"/>
            {/* Hexagon border — thick orange */}
            <path d="M32 5 L57 19 V45 L32 59 L7 45 V19 Z" fill="none" stroke="url(#auth-border-grad)" strokeWidth="3.5" strokeLinejoin="round"/>
            {/* K letter — bold */}
            <path d="M21 17 V47 M21 33 L39 17 M23 31 L41 47" fill="none" stroke="url(#auth-k-grad)" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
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
