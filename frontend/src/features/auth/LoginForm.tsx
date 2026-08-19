import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/ToastContext';
import { fetchApi } from '../../services/api';
import { Button } from '../../components/Button';
import { SEC_ROUTES } from '../../utils/routeSecurity';

interface LoginFormProps {
  onSwitchToRegister: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSwitchToRegister }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const setAuth = useAuthStore((state) => state.setAuth);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (!username.trim() || !password) {
      showToast('Por favor completa todos los campos', 'warning');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetchApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });

      setAuth(response.data.user, response.data.token);
      showToast(`¡Bienvenido de nuevo, ${response.data.user.username}!`, 'success');
      navigate(SEC_ROUTES.DASHBOARD, { replace: true });
    } catch (err: any) {
      showToast(err.message || 'Credenciales incorrectas', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="auth-form animate-fade-in" onSubmit={handleSubmit}>
      <div className="auth-form-header">
        <h2 className="auth-form-title">Iniciar Sesión</h2>
        <p className="auth-form-subtitle">Ingresa tus credenciales para acceder a tu panel</p>
      </div>

      <div className="form-field-group">
        <label className="field-label" htmlFor="login-username">Usuario o Alias</label>
        <div className="input-with-icon">
          <User size={17} className="field-icon" />
          <input
            id="login-username"
            type="text"
            className="enterprise-input"
            placeholder="ej. admin"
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
          <label className="field-label" htmlFor="login-password">Contraseña</label>
          <span className="field-hint">Mínimo 6 caracteres</span>
        </div>
        <div className="input-with-icon">
          <Lock size={17} className="field-icon" />
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            className="enterprise-input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            autoComplete="current-password"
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
      </div>

      <Button
        type="submit"
        className="auth-submit-btn"
        isLoading={isLoading}
      >
        <span>Entrar al Sistema</span>
        {!isLoading && <ArrowRight size={16} />}
      </Button>

      <div className="auth-footer-prompt">
        <span>¿No tienes una cuenta de administrador?</span>
        <button
          type="button"
          className="auth-switch-link"
          onClick={onSwitchToRegister}
        >
          Crear cuenta nueva
        </button>
      </div>
    </form>
  );
};
