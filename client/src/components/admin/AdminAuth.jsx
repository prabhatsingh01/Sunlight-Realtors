import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Loader2, ArrowLeft } from 'lucide-react';
import { api } from '../../utils/api';
import { DEFAULT_LOGO } from '../../utils/brand';
import { SeoHead } from '../SeoHead';
import { PasswordInput } from '../PasswordInput';

const inputClass =
  'w-full px-3.5 py-2.5 border border-slate-300 rounded text-base sm:text-sm focus:outline-none focus:border-[#0B1E4B]';
const linkClass = 'text-xs font-semibold text-[#0B1E4B] hover:text-[#F39C12]';

const AuthCard = ({ title, subtitle, path, children }) => (
  <>
    <SeoHead title={`${title} | Sunlight Realtors`} description="Secure Admin Portal for Sunlight Realtors." path={path} />
    <div className="min-h-screen bg-[#050D24] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-md w-full shadow-2xl overflow-hidden border-t-4 border-[#F39C12]">
        <div className="bg-[#0B1E4B] text-white p-5 sm:p-7 text-center">
          <img src={DEFAULT_LOGO} alt="Sunlight Realtors" className="h-20 sm:h-24 mx-auto bg-white p-1.5 rounded mb-3 object-contain" />
          <h1 className="text-xl font-bold font-heading flex items-center justify-center gap-2">
            <Lock className="w-4 h-4 text-[#F39C12]" /> {title}
          </h1>
          <p className="text-xs text-slate-300 mt-1 break-words">{subtitle}</p>
        </div>
        <div className="p-5 sm:p-7 space-y-4">
          {children}
          <div className="pt-2 text-center">
            <Link to="/" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0B1E4B]">
              <ArrowLeft className="w-3.5 h-3.5" /> Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    </div>
  </>
);

const Notice = ({ error, info }) => (
  <>
    {error && <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded">{error}</div>}
    {info && <div role="status" className="p-3 bg-green-50 border border-green-200 text-green-800 text-xs rounded">{info}</div>}
  </>
);

const SubmitButton = ({ busy, children }) => (
  <button
    type="submit"
    disabled={busy}
    className="w-full bg-[#F39C12] hover:bg-[#D9820B] disabled:opacity-60 text-white font-bold py-3 rounded transition-colors flex items-center justify-center gap-2"
  >
    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
    <span>{children}</span>
  </button>
);

// Runs one request at a time and keeps the message to show.
const useRequest = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const run = async (task) => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await task();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, info, setInfo, setError, run };
};

export const AdminLogin = ({ onSignedIn }) => {
  const [step, setStep] = useState('password'); // password | otp | forgot
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [challenge, setChallenge] = useState('');
  const [sentTo, setSentTo] = useState('');
  const { busy, error, info, setInfo, setError, run } = useRequest();

  const goTo = (next) => {
    setStep(next);
    setOtp('');
    setError('');
    setInfo('');
  };

  const submit = (task) => (e) => {
    e.preventDefault();
    run(task);
  };

  const sendPassword = async () => {
    const { data } = await api.post('/auth/login', { email, password });
    setChallenge(data.challenge);
    setSentTo(data.sentTo);
    goTo('otp');
  };

  const sendCode = async () => {
    const { data } = await api.post('/auth/verify-otp', { challenge, otp });
    await onSignedIn(data);
  };

  const resend = () =>
    run(async () => {
      const { data } = await api.post('/auth/resend-otp', { challenge });
      setChallenge(data.challenge);
      setInfo(data.message);
    });

  const sendResetLink = async () => {
    const { data } = await api.post('/auth/forgot-password', { email });
    setInfo(data.message);
  };

  const emailField = (
    <div>
      <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
      <input
        id="admin-email"
        type="email"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter admin email"
        className={inputClass}
      />
    </div>
  );

  if (step === 'otp') {
    return (
      <AuthCard title="Enter Login Code" subtitle={`We emailed a 6-digit code to ${sentTo}`} path="/admin">
        <form onSubmit={submit(sendCode)} className="space-y-4">
          <Notice error={error} info={info} />
          <div>
            <label htmlFor="admin-otp" className="block text-xs font-semibold text-slate-700 mb-1">One-Time Code (OTP)</label>
            <input
              id="admin-otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className={`${inputClass} text-center tracking-[0.5em] font-bold`}
            />
          </div>
          <SubmitButton busy={busy}>Verify &amp; Sign In</SubmitButton>
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => goTo('password')} className={linkClass}>Back</button>
            <button type="button" onClick={resend} disabled={busy} className={linkClass}>Resend code</button>
          </div>
        </form>
      </AuthCard>
    );
  }

  if (step === 'forgot') {
    return (
      <AuthCard title="Forgot Password" subtitle="We will email you a link to set a new password" path="/admin">
        <form onSubmit={submit(sendResetLink)} className="space-y-4">
          <Notice error={error} info={info} />
          {emailField}
          <SubmitButton busy={busy}>Send Reset Link</SubmitButton>
          <div className="text-center">
            <button type="button" onClick={() => goTo('password')} className={linkClass}>Back to sign in</button>
          </div>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Admin Portal Login" subtitle="Manage properties, website content, enquiries & analytics" path="/admin">
      <form onSubmit={submit(sendPassword)} className="space-y-4">
        <Notice error={error} info={info} />
        {emailField}
        <div>
          <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
          <PasswordInput
            id="admin-password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter admin password"
            className={inputClass}
          />
          <div className="mt-2 text-right">
            <button type="button" onClick={() => goTo('forgot')} className={linkClass}>Forgot password?</button>
          </div>
        </div>
        <SubmitButton busy={busy}>Continue</SubmitButton>
      </form>
    </AuthCard>
  );
};

export const ResetPasswordPage = () => {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const { busy, error, info, setInfo, setError, run } = useRequest();

  const submit = (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('The two passwords do not match');
      return;
    }
    run(async () => {
      const { data } = await api.post('/auth/reset-password', { token, password });
      localStorage.removeItem('sunlight_admin_token');
      setInfo(data.message);
      setDone(true);
    });
  };

  return (
    <AuthCard title="Reset Password" subtitle="Choose a new password for the admin login" path="/admin/reset-password">
      <Notice error={token ? error : 'This page needs the link from your reset email.'} info={info} />
      {token && !done && (
        <form onSubmit={submit} className="space-y-4">
          {[
            ['new-password', 'New Password', password, setPassword],
            ['confirm-password', 'Confirm New Password', confirm, setConfirm],
          ].map(([id, label, value, set]) => (
            <div key={id}>
              <label htmlFor={id} className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
              <PasswordInput
                id={id}
                autoComplete="new-password"
                required
                minLength={8}
                value={value}
                onChange={(e) => set(e.target.value)}
                placeholder="At least 8 characters"
                className={inputClass}
              />
            </div>
          ))}
          <SubmitButton busy={busy}>Set New Password</SubmitButton>
        </form>
      )}
      <div className="text-center">
        <Link to="/admin" className={linkClass}>Go to sign in</Link>
      </div>
    </AuthCard>
  );
};
