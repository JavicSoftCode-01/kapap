import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, CheckCircle2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/ToastContext';
import { fetchApi } from '../../services/api';
import { validatePassword } from '../../utils/validators';
import { USER_ROLES } from '../../utils/constants';
import { Button } from '../../components/Button';

interface RegisterFormProps {
  onSwitchToLogin: () => void;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({ onSwitchToLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const setAuth = useAuthStore((state) => state.setAuth);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const passwordValidation = validatePassword(password);
  const passwordsMatch = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (!username.trim() || !password || !confirmPassword) {
      showToast('Por favor completa todos los campos', 'warning');
      return;
    }

    if (password.length < 6) {
      showToast('La contraseña debe tener al menos 6 caracteres', 'warning');
      return;
    }

    if (password !== confirmPassword) {
      showToast('Las contraseñas no coinciden', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await fetchApi('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      showToast(
        '¡Registro enviado con éxito! Tu cuenta está a la espera de que el Administrador te asigne un rol de acceso.',
        'info'
      );
      
      // Limpiar formulario y cambiar a la pestaña de Iniciar Sesión
      setUsername('');
      setPassword('');
      setConfirmPassword('');
      onSwitchToLogin();
    } catch (err: any) {
      showToast(err.message || 'Error al registrar usuario', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="auth-form animate-fade-in" onSubmit={handleSubmit}>
      <div className="auth-form-header">
        <h2 className="auth-form-title">Crear Cuenta</h2>
        <p className="auth-form-subtitle">Registra tu usuario para acceder al sistema</p>
      </div>

      <div className="form-field-group">
        <label className="field-label" htmlFor="register-username">Nombre de Usuario</label>
        <div className="input-with-icon">
          <User size={17} className="field-icon" />
          <input
            id="register-username"
            type="text"
            className="enterprise-input"
            placeholder="ej. carlos.admin"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={isLoading}
            autoComplete="username"
            required
          />
        </div>
      </div>

      <div className="form-field-group">
        <div className="field-label-row">
          <label className="field-label" htmlFor="register-password">Contraseña</label>
          <span className="field-hint">Mínimo 6 caracteres</span>
        </div>
        <div className="input-with-icon">
          <Lock size={17} className="field-icon" />
          <input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            className="enterprise-input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => setShowPassword(!showPassword)}
            title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
            aria-label="Toggle password visibility"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        {/* Live Password Strength Meter */}
        {password.length > 0 && (
          <div className="password-strength-bar">
            <div className="strength-indicators">
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`strength-step ${
                    passwordValidation.score >= step
                      ? `strength-step--active-${passwordValidation.score}`
                      : ''
                  }`}
                />
              ))}
            </div>
            <span className="strength-text">Seguridad: {passwordValidation.feedback}</span>
          </div>
        )}
      </div>

      <div className="form-field-group">
        <label className="field-label" htmlFor="register-confirm">Confirmar Contraseña</label>
        <div className="input-with-icon">
          <Lock size={17} className="field-icon" />
          <input
            id="register-confirm"
            type={showConfirmPassword ? 'text' : 'password'}
            className={`enterprise-input ${
              confirmPassword.length > 0
                ? passwordsMatch
                  ? 'enterprise-input--valid'
                  : 'enterprise-input--invalid'
                : ''
            }`}
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={isLoading}
            autoComplete="new-password"
            required
          />
          <div className="input-actions-right">
            {passwordsMatch && (
              <CheckCircle2 size={16} className="input-success-icon" />
            )}
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              title={showConfirmPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              aria-label="Toggle confirm password visibility"
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        {passwordsMismatch && (
          <span style={{ fontSize: '0.725rem', color: 'var(--color-error)' }}>
            Las contraseñas no coinciden
          </span>
        )}
      </div>

      <Button
        type="submit"
        className="auth-submit-btn"
        isLoading={isLoading}
      >
        <span>Crear Cuenta & Acceder</span>
        {!isLoading && <ArrowRight size={16} />}
      </Button>

      <div className="auth-footer-prompt">
        <span>¿Ya tienes una cuenta registrada?</span>
        <button
          type="button"
          className="auth-switch-link"
          onClick={onSwitchToLogin}
        >
          Iniciar sesión
        </button>
      </div>
    </form>
  );
};
