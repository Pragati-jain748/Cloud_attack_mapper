import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  Mail, 
  Key, 
  ArrowRight, 
  User, 
  Cloud, 
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2
} from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000';

const Login = () => {
  const navigate = useNavigate();
  
  // Views: 'login', 'otp', 'signup', 'iam_connect', 'forgot'
  const [view, setView] = useState('login'); 
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [otp, setOtp] = useState('');
  const [iamRoleArn, setIamRoleArn] = useState(
    localStorage.getItem('saved_aws_role_arn') || 
    localStorage.getItem('aws_role_arn') || 
    'arn:aws:iam::473366653243:role/CloudAttackMapperReadRole'
  );
  const [awsAccessKey, setAwsAccessKey] = useState(
    localStorage.getItem('saved_aws_access_key') || ''
  );
  const [awsSecretKey, setAwsSecretKey] = useState(
    localStorage.getItem('saved_aws_secret_key') || ''
  );
  const [showAwsCreds, setShowAwsCreds] = useState(
    Boolean(localStorage.getItem('saved_aws_access_key'))
  );
  
  // OTP Countdown (60s)
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    let timer;
    if (view === 'otp' && countdown > 0) {
      timer = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    } else if (countdown === 0) {
      setCanResend(true);
    }
    return () => clearInterval(timer);
  }, [view, countdown]);

  useEffect(() => {
    if (view === 'iam_connect') {
      const savedArn = localStorage.getItem('saved_aws_role_arn') || localStorage.getItem('aws_role_arn');
      if (savedArn) setIamRoleArn(savedArn);
      const savedKey = localStorage.getItem('saved_aws_access_key');
      if (savedKey) {
        setAwsAccessKey(savedKey);
        setShowAwsCreds(true);
      }
      const savedSecret = localStorage.getItem('saved_aws_secret_key');
      if (savedSecret) setAwsSecretKey(savedSecret);
    }
  }, [view]);

  const switchView = (newView) => {
    setView(newView);
    setErrorMessage('');
    setSuccessMessage('');
  };

  // 1. Sign Up (Register real user)
  const handleSignUp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: 'Security Analyst' }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMessage('Account created successfully! Please log in.');
        setView('login');
      } else {
        setErrorMessage(data.detail || 'Registration failed.');
      }
    } catch {
      setErrorMessage('Server connection error. Please make sure the backend is running.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2. Login Step 1: Verify Password -> Send Real OTP to Email
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (res.ok) {
        setOtp('');
        setCountdown(60);
        setCanResend(false);
        setView('otp');
        setSuccessMessage(data.message || `Verification code sent to ${email}.`);
      } else {
        setErrorMessage(data.detail || 'Invalid email or password.');
      }
    } catch {
      setErrorMessage('Unable to connect to authentication server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Login Step 2: Verify Real OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (otp.trim().length !== 6) {
      setErrorMessage('Please enter the 6-digit code received in your email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: otp.trim() }),
      });
      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('auth_token', data.access_token);
        localStorage.setItem('user_email', data.email);
        localStorage.setItem('user_id', data.user_id);
        setView('iam_connect');
      } else {
        setErrorMessage(data.detail || 'Invalid or expired verification code.');
      }
    } catch {
      setErrorMessage('Verification failed. Please check the code and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4. Resend Real OTP
  const handleResendOtp = async () => {
    if (!canResend) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await fetch(`${API_BASE}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setCountdown(60);
        setCanResend(false);
        setSuccessMessage('A fresh verification code has been sent to your email.');
      } else {
        setErrorMessage(data.detail || 'Failed to resend code.');
      }
    } catch {
      setErrorMessage('Network error while resending code.');
    }
  };

  // 5. Connect Real AWS Account via IAM Role
  const handleConnectAws = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!iamRoleArn.trim()) {
      setErrorMessage('Please enter a valid AWS IAM Role ARN to connect.');
      return;
    }

    setIsSubmitting(true);
    try {
      const userId = Number(localStorage.getItem('user_id') || 1);
      const res = await fetch(`${API_BASE}/aws/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          role_arn: iamRoleArn.trim(), 
          user_id: userId,
          access_key_id: awsAccessKey.trim() || undefined,
          secret_access_key: awsSecretKey.trim() || undefined
        }),
      });
      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('aws_account_id', data.account_id || '473366653243');
        localStorage.setItem('aws_role_arn', iamRoleArn.trim());
        localStorage.setItem('saved_aws_role_arn', iamRoleArn.trim());
        if (awsAccessKey.trim()) localStorage.setItem('saved_aws_access_key', awsAccessKey.trim());
        if (awsSecretKey.trim()) localStorage.setItem('saved_aws_secret_key', awsSecretKey.trim());
        navigate('/dashboard');
      } else {
        setErrorMessage(data.detail || 'Failed to connect AWS Account.');
      }
    } catch {
      setErrorMessage('Error connecting to AWS backend service.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex items-center justify-center p-4 font-sans text-white">
      <div className={`w-full transition-all duration-200 ${view === 'iam_connect' ? 'max-w-md' : 'max-w-sm'}`}>
        
        {/* Logo & Title */}
        <div className="text-center mb-6">
          <Shield 
            className="w-10 h-10 mx-auto mb-2 text-blue-500 cursor-pointer hover:scale-105 transition-transform" 
            onClick={() => navigate('/')} 
          />
          <h1 className="text-2xl font-bold tracking-tight text-white">
            CloudMapper
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            {view === 'login' && 'Sign in to continue'}
            {view === 'otp' && 'Two-factor verification'}
            {view === 'signup' && 'Create your account'}
            {view === 'iam_connect' && 'Connect AWS Environment'}
            {view === 'forgot' && 'Reset your password'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-zinc-950/85 border border-white/10 backdrop-blur-xl p-6 rounded-2xl shadow-2xl">
          
          {/* Notifications */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-start gap-2.5">
              <AlertCircle size={15} className="shrink-0 text-red-400 mt-0.5" />
              <div className="flex-1 break-words leading-relaxed text-[11px] overflow-hidden">
                {errorMessage}
              </div>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* VIEW: LOGIN */}
          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Email</label>
                <div className="relative">
                  <input 
                    type="email" 
                    placeholder="name@company.com" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full py-2 pl-9 pr-3 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
                    required
                  />
                  <Mail className="absolute left-3 top-2.5 text-zinc-500" size={15} />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-medium text-gray-300">Password</label>
                  <button 
                    type="button" 
                    onClick={() => switchView('forgot')}
                    className="text-[11px] text-blue-400 hover:text-blue-300 cursor-pointer"
                  >
                    Forgot?
                  </button>
                </div>
                <div className="relative">
                  <input 
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full py-2 pl-9 pr-9 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
                    required
                  />
                  <Key className="absolute left-3 top-2.5 text-zinc-500" size={15} />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Sending Code...' : 'Continue'}
              </button>

              <div className="text-center pt-3 border-t border-white/5 text-xs text-gray-400">
                Don't have an account?{' '}
                <button 
                  type="button" 
                  onClick={() => switchView('signup')} 
                  className="font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            </form>
          )}

          {/* VIEW: OTP */}
          {view === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="text-center">
                <p className="text-xs text-gray-400">
                  Enter 6-digit code sent to <br />
                  <span className="text-gray-200 font-medium font-mono">{email}</span>
                </p>
              </div>

              <div>
                <input 
                  type="text" 
                  maxLength="6"
                  placeholder="000000" 
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full py-3 rounded-lg bg-zinc-900 border border-zinc-700 text-center font-mono text-2xl font-bold tracking-[0.4em] text-white focus:outline-none focus:border-blue-500 transition-colors"
                  autoFocus
                  required
                />
              </div>

              <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Verifying...' : 'Verify & Log In'}
              </button>

              <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-white/5">
                <button 
                  type="button" 
                  onClick={() => switchView('login')} 
                  className="hover:text-white cursor-pointer"
                >
                  ← Back
                </button>
                {canResend ? (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
                  >
                    Resend Code
                  </button>
                ) : (
                  <span className="font-mono text-zinc-500">
                    Resend in {countdown}s
                  </span>
                )}
              </div>
            </form>
          )}

          {/* VIEW: SIGN UP */}
          {view === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Full Name</label>
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Alex Morgan" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full py-2 pl-9 pr-3 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
                    required
                  />
                  <User className="absolute left-3 top-2.5 text-zinc-500" size={15} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Email</label>
                <div className="relative">
                  <input 
                    type="email" 
                    placeholder="name@company.com" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full py-2 pl-9 pr-3 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
                    required
                  />
                  <Mail className="absolute left-3 top-2.5 text-zinc-500" size={15} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Password</label>
                <div className="relative">
                  <input 
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min 6 characters" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full py-2 pl-9 pr-9 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
                    required
                  />
                  <Key className="absolute left-3 top-2.5 text-zinc-500" size={15} />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Creating...' : 'Sign Up'}
              </button>

              <div className="text-center pt-3 border-t border-white/5 text-xs text-gray-400">
                Already have an account?{' '}
                <button 
                  type="button" 
                  onClick={() => switchView('login')} 
                  className="font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  Log In
                </button>
              </div>
            </form>
          )}

          {/* VIEW: IAM CONNECT (REAL AWS ACCOUNT) */}
          {view === 'iam_connect' && (
            <form onSubmit={handleConnectAws} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  AWS IAM Role ARN
                </label>
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="arn:aws:iam::473366653243:role/CloudAttackMapperReadRole" 
                    value={iamRoleArn}
                    onChange={(e) => setIamRoleArn(e.target.value)}
                    className="w-full py-2 pl-9 pr-3 rounded-lg bg-zinc-900 border border-zinc-800 font-mono text-[11px] text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                    required
                  />
                  <Cloud className="absolute left-3 top-2.5 text-zinc-500" size={15} />
                </div>
                <p className="text-[11px] text-gray-500 mt-1">
                  Read-only audit role (e.g. SecurityAudit policy).
                </p>
              </div>

              {/* Optional AWS Access Keys toggle */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowAwsCreds(!showAwsCreds)}
                  className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
                >
                  {showAwsCreds ? '− Hide AWS Access Keys' : '+ Add AWS Access Keys (Optional)'}
                </button>

                {showAwsCreds && (
                  <div className="mt-2.5 space-y-2.5 p-3 rounded-lg bg-zinc-900/60 border border-zinc-800/80">
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">AWS Access Key ID</label>
                      <input 
                        type="text" 
                        placeholder="AKIAIOSFODNN7EXAMPLE" 
                        value={awsAccessKey}
                        onChange={(e) => setAwsAccessKey(e.target.value)}
                        className="w-full py-1.5 px-2.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">AWS Secret Access Key</label>
                      <input 
                        type="password" 
                        placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY" 
                        value={awsSecretKey}
                        onChange={(e) => setAwsSecretKey(e.target.value)}
                        className="w-full py-1.5 px-2.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-3 bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isSubmitting ? 'Verifying with AWS STS...' : 'Connect AWS Account'} <ArrowRight size={14} />
              </button>
            </form>
          )}

          {/* VIEW: FORGOT PASSWORD */}
          {view === 'forgot' && (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Email</label>
                <div className="relative">
                  <input 
                    type="email" 
                    placeholder="name@company.com" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full py-2 pl-9 pr-3 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                    required
                  />
                  <Mail className="absolute left-3 top-2.5 text-zinc-500" size={15} />
                </div>
              </div>

              <button 
                type="button"
                onClick={() => switchView('login')}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
              >
                Send Reset Link
              </button>

              <div className="text-center pt-2">
                <button 
                  type="button" 
                  onClick={() => switchView('login')} 
                  className="text-xs text-gray-400 hover:text-white cursor-pointer"
                >
                  ← Back to Login
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default Login;
