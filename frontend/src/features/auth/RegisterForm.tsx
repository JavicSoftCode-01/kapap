import React, { useState } from 'react';
import { User, Lock, Shield, Eye, EyeOff, CheckCircle2, ArrowRight } from 'lucide-react';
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
  const [rol, setRol] = useState<string>(USER_ROLES.ADMIN);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const setAuth = useAuthStore((state) => state.setAuth);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const passwordValidation = validatePassword(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim() || !password) {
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
      const response = await fetchApi('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: username.trim(),
          password,
          rol,
        }),
      });

      setAuth(response.data.user, response.data.token);
      showToast('¡Cuenta creada con éxito! Bienvenido a KAPACK', 'success');
      navigate('/');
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
        <p className="auth-form-subtitle">Registra un nuevo usuario para operar el sistema</p>
      </div>

      <div className="form-field-group">
        <label className="field-label" htmlFor="register-username">Nombre de Usuario</label>
        <div className="input-with-icon">
          <User size={17} className="field-icon" />
          <input
            id="register-username"
            type="text"
            className="enterprise-input"
            placeholder="ej. carlos.entrenador"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={isLoading}
            autoComplete="username"
            required
          />
        </div>
      </div>

      <div className="form-field-group">
        <label className="field-label" htmlFor="register-role">Rol / Nivel de Acceso</label>
        <div className="input-with-icon">
          <Shield size={17} className="field-icon" />
          <select
            id="register-role"
            className="enterprise-input enterprise-select"
            value={rol}
            onChange={(e) => setRol(e.target.value)}
            disabled={isLoading}
          >
            <option value={USER_ROLES.ADMIN}>Administrador (Acceso Total)</option>
            <option value={USER_ROLES.GERENTE}>Gerente de Sede</option>
            <option value={USER_ROLES.RECEPCION}>Recepción / Caja POS</option>
            <option value={USER_ROLES.ENTRENADOR}>Instructor / Entrenador</option>
          </select>
        </div>
      </div>

      <div className="form-field-group">
        <label className="field-label" htmlFor="register-password">Contraseña</label>
        <div className="input-with-icon">
          <Lock size={17} className="field-icon" />
          <input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            className="enterprise-input"
            placeholder="Mínimo 6 caracteres"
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
            type={showPassword ? 'text' : 'password'}
            className={`enterprise-input ${
              confirmPassword.length > 0
                ? passwordsMatch
                  ? 'enterprise-input--valid'
                  : 'enterprise-input--invalid'
                : ''
            }`}
            placeholder="Repite la contraseña"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={isLoading}
            autoComplete="new-password"
            required
          />
          {passwordsMatch && (
            <CheckCircle2 size={16} className="input-success-icon" />
          )}
        </div>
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
