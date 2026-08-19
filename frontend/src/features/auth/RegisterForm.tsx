import React, { useState, useMemo } from 'react';
import { User, Lock, Eye, EyeOff, CheckCircle2, XCircle, ArrowRight, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../components/ToastContext';
import { fetchApi } from '../../services/api';
import { validatePassword, validateUsername } from '../../utils/validators';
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
  const [touched, setTouched] = useState({ username: false, password: false, confirm: false });
  const [focused, setFocused] = useState({ username: false, password: false, confirm: false });

  const { showToast } = useToast();
  const navigate = useNavigate();

  // Validaciones en tiempo real
  const usernameValidation = useMemo(() => validateUsername(username), [username]);
  const passwordValidation = useMemo(() => validatePassword(password), [password]);
  const passwordsMatch = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  // Estados de validez por campo
  const isUsernameValid = username.length > 0 && usernameValidation.isValid;
  const isUsernameInvalid = username.length > 0 && !usernameValidation.isValid;
  const showUsernameError = touched.username && !focused.username && isUsernameInvalid;

  const isPasswordValid = password.length > 0 && passwordValidation.isValid;
  const isPasswordInvalid = password.length > 0 && !passwordValidation.isValid;
  const showPasswordErrors = touched.password && !focused.password && isPasswordInvalid;

  const isConfirmValid = confirmPassword.length > 0 && passwordsMatch;
  const isConfirmInvalid = confirmPassword.length > 0 && passwordsMismatch;
  const showConfirmError = touched.confirm && !focused.confirm && isConfirmInvalid;

  // Sanitiza el input de usuario en tiempo real (rechaza caracteres inválidos)
  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Solo permite letras, números, punto y guion bajo
    const sanitized = e.target.value.replace(/[^a-zA-Z0-9._]/g, '');
    setUsername(sanitized);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    // Marcar todos como tocados y desenfocados para mostrar errores si los hay
    setTouched({ username: true, password: true, confirm: true });
    setFocused({ username: false, password: false, confirm: false });

    if (!username.trim() || !password || !confirmPassword) {
      showToast('Por favor completa todos los campos', 'warning');
      return;
    }

    if (!usernameValidation.isValid) {
      showToast(`Usuario inválido: ${usernameValidation.error}`, 'error');
      return;
    }

    if (!passwordValidation.isValid) {
      const firstError = passwordValidation.errors[0];
      showToast(`Contraseña inválida: ${firstError}`, 'error');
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
      setTouched({ username: false, password: false, confirm: false });
      setFocused({ username: false, password: false, confirm: false });
      onSwitchToLogin();
    } catch (err: any) {
      showToast(err.message || 'Error al registrar usuario', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate autoComplete="off">
      <div className="auth-form-header">
        <h2 className="auth-form-title">Crear Cuenta</h2>
        <p className="auth-form-subtitle">Registra tu usuario para acceder al sistema</p>
      </div>

      {/* Username Field */}
      <div className="form-field-group">
        <div className="field-label-row">
          <label className="field-label" htmlFor="register-username">Usuario</label>
          <span className="field-hint">3-20 caracteres · Solo letras y números</span>
        </div>
        <div className="input-with-icon">
          <User size={20} className="field-icon" />
          <input
            id="register-username"
            name="new_account_user"
            type="text"
            className={`enterprise-input input-with-counter ${
              username.length > 0
                ? isUsernameValid
                  ? 'enterprise-input--valid'
                  : 'enterprise-input--invalid'
                : ''
            }`}
            placeholder="ej. carlos.admin"
            value={username}
            onChange={handleUsernameChange}
            onFocus={() => setFocused((f) => ({ ...f, username: true }))}
            onBlur={() => {
              setFocused((f) => ({ ...f, username: false }));
              setTouched((t) => ({ ...t, username: true }));
            }}
            disabled={isLoading}
            maxLength={20}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            required
          />
          <div className="input-actions-right">
            {isUsernameValid && (
              <CheckCircle2 size={20} className="input-success-icon" />
            )}
            {isUsernameInvalid && (
              <XCircle size={20} className="input-error-icon" />
            )}
            <span className={`input-char-counter ${username.length > 18 ? 'input-char-counter--warn' : ''}`}>
              {username.length}/20
            </span>
          </div>
        </div>
        {showUsernameError && (
          <div className="field-error-msg">
            <AlertCircle size={15} />
            <span>{usernameValidation.error}</span>
          </div>
        )}
      </div>

      {/* Password Field */}
      <div className="form-field-group">
        <div className="field-label-row">
          <label className="field-label" htmlFor="register-password">Contraseña</label>
          <span className="field-hint">8-12 caracteres · May. + min. + número</span>
        </div>
        <div className="input-with-icon">
          <Lock size={20} className="field-icon" />
          <input
            id="register-password"
            name="new_account_password"
            type="text"
            className={`enterprise-input ${!showPassword ? 'enterprise-input-masked' : ''} ${
              password.length > 0
                ? isPasswordValid
                  ? 'enterprise-input--valid'
                  : 'enterprise-input--invalid'
                : ''
            }`}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value.slice(0, 12))}
            onFocus={() => setFocused((f) => ({ ...f, password: true }))}
            onBlur={() => {
              setFocused((f) => ({ ...f, password: false }));
              setTouched((t) => ({ ...t, password: true }));
            }}
            disabled={isLoading}
            maxLength={12}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            required
          />
          <div className="input-actions-right">
            {isPasswordValid && (
              <CheckCircle2 size={20} className="input-success-icon" />
            )}
            {isPasswordInvalid && (
              <XCircle size={20} className="input-error-icon" />
            )}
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

        {/* Password Rule Errors */}
        {showPasswordErrors && passwordValidation.error && (
          <div className="field-error-msg">
            <AlertCircle size={15} />
            <span>{passwordValidation.error}</span>
          </div>
        )}
      </div>

      {/* Confirm Password Field */}
      <div className="form-field-group">
        <label className="field-label" htmlFor="register-confirm">Confirmar Contraseña</label>
        <div className="input-with-icon">
          <Lock size={20} className="field-icon" />
          <input
            id="register-confirm"
            name="new_account_password_confirm"
            type="text"
            className={`enterprise-input ${!showConfirmPassword ? 'enterprise-input-masked' : ''} ${
              confirmPassword.length > 0
                ? isConfirmValid
                  ? 'enterprise-input--valid'
                  : 'enterprise-input--invalid'
                : ''
            }`}
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value.slice(0, 12))}
            onFocus={() => setFocused((f) => ({ ...f, confirm: true }))}
            onBlur={() => {
              setFocused((f) => ({ ...f, confirm: false }));
              setTouched((t) => ({ ...t, confirm: true }));
            }}
            disabled={isLoading}
            maxLength={12}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            required
          />
          <div className="input-actions-right">
            {isConfirmValid && (
              <CheckCircle2 size={20} className="input-success-icon" />
            )}
            {isConfirmInvalid && (
              <XCircle size={20} className="input-error-icon" />
            )}
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              title={showConfirmPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              aria-label="Toggle confirm password visibility"
            >
              {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>
        {showConfirmError && (
          <div className="field-error-msg">
            <AlertCircle size={15} />
            <span>Las contraseñas no coinciden</span>
          </div>
        )}
      </div>

      <Button
        type="submit"
        className="auth-submit-btn"
        isLoading={isLoading}
      >
        <span>Crear Cuenta & Acceder</span>
        {!isLoading && <ArrowRight size={20} />}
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
