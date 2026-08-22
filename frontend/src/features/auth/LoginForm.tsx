import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/ToastContext';
import { fetchApi } from '../../services/api';
import { Button } from '../../components/Button';
import { SEC_ROUTES } from '../../utils/routeSecurity';

import { containsSqlInjection } from '../../utils/validators';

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

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Sanitiza en tiempo real: solo permite caracteres seguros (letras, números, punto, guion bajo)
    const sanitized = e.target.value.replace(/[^a-zA-Z0-9._]/g, '').slice(0, 20);
    setUsername(sanitized);
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Máximo 20 caracteres en contraseña
    setPassword(e.target.value.slice(0, 20));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (!username.trim() || !password) {
      showToast('Por favor completa todos los campos', 'warning');
      return;
    }

    if (containsSqlInjection(username) || containsSqlInjection(password)) {
      showToast('Intento de acceso bloqueado: caracteres no permitidos por seguridad', 'error');
      return;
    }

    if (username.trim().length > 20) {
      showToast('El usuario no puede superar los 20 caracteres', 'warning');
      return;
    }

    if (password.length > 20) {
      showToast('La contraseña no puede superar los 20 caracteres', 'warning');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetchApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });

      setAuth(response.data.user, response.data.token);
      showToast(`¡Bienvenido de nuevo, @${response.data.user.username}!`, 'success');
      navigate(SEC_ROUTES.DASHBOARD, { replace: true });
    } catch (err: any) {
      showToast(err.message || 'Credenciales incorrectas', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="auth-form-header">
        <h2 className="auth-form-title">Iniciar Sesión</h2>
        <p className="auth-form-subtitle">Ingresa tus credenciales para acceder a tu panel</p>
      </div>

      <div className="form-field-group">
        <div className="field-label-row">
          <label className="field-label" htmlFor="login-username">Usuario</label>
          <span className="field-hint">Máx. 20 caracteres</span>
        </div>
        <div className="input-with-icon">
          <User size={20} className="field-icon" />
          <input
            id="login-username"
            type="text"
            className="enterprise-input"
            placeholder="ej. admin"
            value={username}
            onChange={handleUsernameChange}
            disabled={isLoading}
            maxLength={20}
            autoComplete="username"
            required
          />
        </div>
      </div>

      <div className="form-field-group">
        <div className="field-label-row">
          <label className="field-label" htmlFor="login-password">Contraseña</label>
          <span className="field-hint">Máx. 20 caracteres</span>
        </div>
        <div className="input-with-icon">
          <Lock size={20} className="field-icon" />
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            className="enterprise-input"
            placeholder="••••••••"
            value={password}
            onChange={handlePasswordChange}
            disabled={isLoading}
            maxLength={20}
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
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        className="auth-submit-btn"
        isLoading={isLoading}
        icon={null}
        loadingText="Verificando..."
      >
        <span>Entrar al Sistema</span>
        {!isLoading && <ArrowRight size={20} />}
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
