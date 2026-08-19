import React from 'react';
import { Shield, Zap, Award, Sparkles } from 'lucide-react';
import fondoKapap from '../assets/fondo_kapap.png';
import './AuthLayout.css';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="auth-layout">
      {/* Visual Branding Section */}
      <div className="auth-visual-side">
        <div className="auth-visual-glow"></div>
        <div className="auth-visual-content">
          <div className="auth-badge">
            <Sparkles size={18} className="auth-badge-icon" />
            <span>Sistema Integral de Gestión v1.0</span>
          </div>

          <h1 className="auth-visual-title">
            Potencia tu <span className="auth-title-gradient">Academia</span> al siguiente nivel
          </h1>
          <p className="auth-visual-desc">
            Control integral de miembros, ventas POS en tiempo real, inventario con Kardex sincronizado y gestión de nóminas para instructores.
          </p>

          <div className="auth-feature-list">
            <div className="auth-feature-card">
              <div className="auth-feature-icon-box">
                <Shield size={28} />
              </div>
              <div>
                <h4>Seguridad & Auditoría</h4>
                <p>Inmutabilidad contable y control de roles por usuario.</p>
              </div>
            </div>

            <div className="auth-feature-card">
              <div className="auth-feature-icon-box">
                <Zap size={28} />
              </div>
              <div>
                <h4>Punto de Venta Ultrarrápido</h4>
                <p>Múltiples métodos de pago con cálculo automático de vuelto.</p>
              </div>
            </div>

            <div className="auth-feature-card">
              <div className="auth-feature-icon-box">
                <Award size={28} />
              </div>
              <div>
                <h4>Membresías & Aforos</h4>
                <p>Alertas de vencimiento y cupos dinámicos por horario.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-visual-footer">
          <span>© {new Date().getFullYear()} KAPACK Combat & Fitness. Todos los derechos reservados.</span>
        </div>
      </div>

      {/* Form Container Side with Translucent Thematic Background */}
      <div className="auth-form-side">
        <div
          className="auth-form-bg-image"
          style={{ backgroundImage: `url(${fondoKapap})` }}
          aria-hidden="true"
        />
        <div className="auth-form-bg-overlay" aria-hidden="true" />
        <div className="auth-form-glow-spot" aria-hidden="true" />

        <div className="auth-form-wrapper">
          {children}
        </div>
      </div>
    </div>
  );
};
