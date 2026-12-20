import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  forgotPasswordRequest,
  registerAdmin,
  resendOtpRequest,
  resetPasswordRequest,
  verifyResetOtp,
} from '../services/authService';
import OtpInput from '../components/OtpInput';

const SUBTITLES = {
  login: 'Boutique Admin Portal',
  register: 'Create New Account',
  'verify-register': 'Verify Your Email',
  forgot: 'Forgot Password',
  'verify-reset': 'Verify Reset Code',
  'reset-password': 'Reset Password',
};

const LoginPage = () => {
  const { admin, login, verifyRegistration } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (admin) {
    return <Navigate to="/dashboard" replace />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setInfo('');
    setOtp('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    try {
      setSubmitting(true);
      await login({ email: email.trim(), password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('All fields are required.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await registerAdmin({
        name: name.trim(),
        email: email.trim(),
        password,
        confirmPassword,
      });
      setInfo(res.message || 'Verification code sent to your email.');
      setCooldown(60);
      setOtp('');
      setMode('verify-register');
    } catch (err) {
      setError(err.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyRegistrationOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4}$/.test(otp)) {
      setError('Please enter the 4-digit verification code.');
      return;
    }

    try {
      setSubmitting(true);
      await verifyRegistration({ email: email.trim(), otp });
      showToast('Account verified! Welcome to NiNila.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await forgotPasswordRequest({ email: email.trim() });
      setInfo(res.message);
      setCooldown(60);
      setOtp('');
      setMode('verify-reset');
    } catch (err) {
      setError(err.message || 'Unable to process request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyResetOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4}$/.test(otp)) {
      setError('Please enter the 4-digit verification code.');
      return;
    }

    try {
      setSubmitting(true);
      await verifyResetOtp({ email: email.trim(), otp });
      setPassword('');
      setConfirmPassword('');
      setInfo('Code verified. Please set your new password.');
      setMode('reset-password');
    } catch (err) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!password || !confirmPassword) {
      setError('Please enter and confirm your new password.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await resetPasswordRequest({
        email: email.trim(),
        newPassword: password,
        confirmPassword,
      });
      showToast(res.message || 'Password reset successfully.');
      setPassword('');
      setConfirmPassword('');
      switchMode('login');
    } catch (err) {
      setError(err.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async (purpose) => {
    if (cooldown > 0) return;
    setError('');
    try {
      setSubmitting(true);
      const res = await resendOtpRequest({ email: email.trim(), purpose });
      setInfo(res.message);
      setCooldown(60);
    } catch (err) {
      setError(err.message || 'Unable to resend code.');
    } finally {
      setSubmitting(false);
    }
  };

  const linkButtonStyle = {
    background: 'none',
    border: 'none',
    padding: 0,
    color: 'var(--color-burgundy)',
    fontWeight: 600,
    cursor: 'pointer',
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-title">NiNila</div>
          <div className="brand-subtitle">Tailoring &amp; Designs</div>
          <div className="login-divider" />
          <p className="page-subtitle">{SUBTITLES[mode]}</p>
        </div>

        {error && <div className="alert-error">{error}</div>}
        {info && (
          <div
            style={{
              backgroundColor: 'var(--color-success-bg)',
              color: 'var(--color-success)',
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '13px',
              marginBottom: '16px',
            }}
          >
            {info}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="admin@ninila.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '8px' }}>
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div className="password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div style={{ textAlign: 'right', marginBottom: '16px', fontSize: '12px' }}>
              <button
                type="button"
                style={linkButtonStyle}
                onClick={() => switchMode('forgot')}
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>

            <div
              style={{
                textAlign: 'center',
                marginTop: '16px',
                fontSize: '13px',
                color: 'var(--color-text-secondary)',
              }}
            >
              Don&apos;t have an account?{' '}
              <button
                type="button"
                style={linkButtonStyle}
                onClick={() => switchMode('register')}
              >
                Create New Account
              </button>
            </div>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegisterSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                className="input"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="admin@ninila.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">
                Password
              </label>
              <div className="password-wrap">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm-password">
                Confirm Password
              </label>
              <input
                id="reg-confirm-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '8px' }}
              disabled={submitting}
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>

            <div
              style={{
                textAlign: 'center',
                marginTop: '16px',
                fontSize: '13px',
                color: 'var(--color-text-secondary)',
              }}
            >
              Already have an account?{' '}
              <button
                type="button"
                style={linkButtonStyle}
                onClick={() => switchMode('login')}
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {(mode === 'verify-register' || mode === 'verify-reset') && (
          <form
            onSubmit={
              mode === 'verify-register'
                ? handleVerifyRegistrationOtp
                : handleVerifyResetOtp
            }
            noValidate
          >
            <p
              style={{
                textAlign: 'center',
                fontSize: '13px',
                color: 'var(--color-text-secondary)',
                margin: '0 0 8px',
              }}
            >
              Enter the 4-digit code sent to <strong>{email}</strong>
            </p>

            <OtpInput value={otp} onChange={setOtp} disabled={submitting} />

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              {submitting ? 'Verifying...' : 'Verify Code'}
            </button>

            <div
              style={{
                textAlign: 'center',
                marginTop: '16px',
                fontSize: '13px',
                color: 'var(--color-text-secondary)',
              }}
            >
              {cooldown > 0 ? (
                <span>Resend code in {cooldown}s</span>
              ) : (
                <button
                  type="button"
                  style={linkButtonStyle}
                  onClick={() =>
                    handleResendOtp(mode === 'verify-register' ? 'register' : 'reset')
                  }
                  disabled={submitting}
                >
                  Resend Code
                </button>
              )}
            </div>

            <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '13px' }}>
              <button
                type="button"
                style={linkButtonStyle}
                onClick={() => switchMode('login')}
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="forgot-email">
                Registered Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                className="input"
                placeholder="admin@ninila.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '8px' }}
              disabled={submitting}
            >
              {submitting ? 'Sending Code...' : 'Send Verification Code'}
            </button>

            <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '13px' }}>
              <button
                type="button"
                style={linkButtonStyle}
                onClick={() => switchMode('login')}
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {mode === 'reset-password' && (
          <form onSubmit={handleResetPasswordSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="reset-new-password">
                New Password
              </label>
              <div className="password-wrap">
                <input
                  id="reset-new-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reset-confirm-password">
                Confirm New Password
              </label>
              <input
                id="reset-confirm-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '8px' }}
              disabled={submitting}
            >
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
