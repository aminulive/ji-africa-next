"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  ShieldCheck,
  KeyRound,
  MailCheck,
  RefreshCw,
  ShoppingBag,
  Store,
  Eye,
  EyeOff,
} from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import GoogleAuthWrapper from '../components/GoogleAuthWrapper';
import BrandLogo from '../components/BrandLogo';
import TurnstileWidget, { useTurnstileSiteKey } from '../components/TurnstileWidget';
import ShopLocationFields, { composeShopAddressLabel } from '../components/ShopLocationFields';

const API_URL = 'https://ji-africa-backend.onrender.com/api';

function isSafeInternalPath(path: string | null | undefined): path is string {
  return Boolean(
    path &&
      path.startsWith('/') &&
      !path.startsWith('//') &&
      !path.startsWith('/login')
  );
}

function LoginPageContent() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'verify'>('login');
  const [accountType, setAccountType] = useState<'buyer' | 'seller'>('buyer');
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);
  const [resendingCode, setResendingCode] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [pendingReturnPath, setPendingReturnPath] = useState('');

  // Login / Shared States
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Extended Registration States
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopState, setShopState] = useState('');
  const [shopLga, setShopLga] = useState('');
  const [shopStreetAddress, setShopStreetAddress] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [socials, setSocials] = useState({
    facebook: '',
    twitter: '',
    instagram: '',
    tiktok: '',
    youtube: '',
    whatsapp: '',
  });

  // Compliance & Newsletter States
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const { configured: turnstileConfigured } = useTurnstileSiteKey();
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(true);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [jiTrustEnrolled, setJiTrustEnrolled] = useState(false);
  const [jiTrustTermsAccepted, setJiTrustTermsAccepted] = useState(false);
  const [showJiTrustModal, setShowJiTrustModal] = useState(false);
  const [payoutBankName, setPayoutBankName] = useState('');
  const [payoutAccountNumber, setPayoutAccountNumber] = useState('');
  const [payoutAccountName, setPayoutAccountName] = useState('');
  const [showOptionalSellerDetails, setShowOptionalSellerDetails] = useState(false);

  // Verification & Password Reset States
  const [otpCode, setOtpCode] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [newPassword, setNewPassword] = useState('');

  const hasGoogleClient = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

  const getPostAuthDestination = (consume = false) => {
    if (typeof window === 'undefined') return '/';
    fetch(`${API_URL}/auth/ping`, { cache: 'no-store' }).catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const paramRedirect = params.get('redirect');
    const savedRedirect = localStorage.getItem('ji_redirect_after_login');

    if (consume) {
      localStorage.removeItem('ji_redirect_after_login');
    }

    if (isSafeInternalPath(paramRedirect)) return paramRedirect;
    if (isSafeInternalPath(savedRedirect)) return savedRedirect;
    if (localStorage.getItem('ji_flyer_draft')) return '/sell';
    return '/';
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paramRedirect = params.get('redirect');
    const savedRedirect = localStorage.getItem('ji_redirect_after_login');
    const resolvedReturn = isSafeInternalPath(paramRedirect)
      ? paramRedirect
      : isSafeInternalPath(savedRedirect)
      ? savedRedirect
      : '';
    if (resolvedReturn) {
      setPendingReturnPath(resolvedReturn);
      localStorage.setItem('ji_redirect_after_login', resolvedReturn);
    }

    if (params.get('mode') === 'register') {
      setMode('register');
    }
    if (params.get('role') === 'seller' || resolvedReturn === '/sell') {
      setAccountType('seller');
    }
    const urlRef = (params.get('ref') || '').trim();
    if (urlRef) {
      setReferralCode(urlRef);
      localStorage.setItem('ji_ref_code', urlRef);
      setMode('register');
    } else {
      const savedRef = localStorage.getItem('ji_ref_code') || '';
      if (savedRef) setReferralCode(savedRef);
    }
    try {
      const rawDraft = localStorage.getItem('ji_flyer_draft');
      if (rawDraft) {
        const draft = JSON.parse(rawDraft);
        if (draft?.phone && !phone) setPhone(String(draft.phone));
        if (draft?.location && !shopAddress) setShopAddress(String(draft.location));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const completeSession = (data: any) => {
    localStorage.setItem('ji_user', JSON.stringify(data.user));
    localStorage.setItem('ji_token', data.token);
    if (typeof window !== 'undefined') {
      const pendingEmail = String(data?.user?.email || email || '').trim().toLowerCase();
      if (pendingEmail) {
        sessionStorage.setItem('ji_pending_verify_email', pendingEmail);
      }
    }
    window.dispatchEvent(new Event('ji_user_updated'));
    const dest = getPostAuthDestination(true);
    router.push(dest);
    router.refresh();
    setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.pathname === '/login') {
        window.location.href = dest;
      }
    }, 600);
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse?.credential) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credential: credentialResponse.credential,
          referral_code: referralCode || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        completeSession(data);
      } else {
        setError(data.error || 'Google sign-in failed.');
      }
    } catch {
      setError('Network error during Google sign-in.');
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleResendVerification = async () => {
    let targetEmail = email.trim();
    if (!targetEmail && typeof window !== 'undefined') {
      try {
        const u = JSON.parse(localStorage.getItem('ji_user') || '{}');
        if (u?.email) {
          targetEmail = String(u.email).trim();
          setEmail(targetEmail);
        }
      } catch {}
    }
    if (!targetEmail || resendCooldown > 0 || resendingCode) return;
    setResendingCode(true);
    setError('');
    setSuccessMsg('');

    try {
      const res = await fetch(`${API_URL}/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(data.message || `A new 6-digit code was sent to ${email}.`);
        setResendCooldown(30);
      } else {
        setError(data.error || 'Could not resend verification code.');
      }
    } catch {
      setError('Network error while resending code.');
    } finally {
      setResendingCode(false);
    }
  };

  const parseApiResponse = async (res: Response) => {
    const raw = await res.text();
    try {
      return raw ? JSON.parse(raw) : {};
    } catch {
      return { error: `Server returned an unexpected response (${res.status}). Please try again.` };
    }
  };

  const fetchWithWakeRetry = async (url: string, init: RequestInit): Promise<Response> => {
    try {
      return await fetch(url, init);
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      return await fetch(url, init);
    }
  };

  const verifyOtpNow = async (rawCode?: string) => {
    if (submittingRef.current || loading) return;

    let targetEmail = email.trim().toLowerCase();
    if (!targetEmail && typeof window !== 'undefined') {
      try {
        const sessionEmail = sessionStorage.getItem('ji_pending_verify_email') || '';
        const savedUser = JSON.parse(localStorage.getItem('ji_user') || '{}');
        targetEmail = (sessionEmail || savedUser?.email || '').trim().toLowerCase();
        if (targetEmail) setEmail(targetEmail);
      } catch {}
    }

    const cleanOtp = String(rawCode ?? otpCode).replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setError('Please enter or paste the full 6-digit verification code from your email.');
      return;
    }
    if (!targetEmail) {
      setError('Session email missing. Please log in and verify from your Profile page.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      const res = await fetchWithWakeRetry(`${API_URL}/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, code: cleanOtp }),
      });
      const data = await parseApiResponse(res);
      if (res.ok) {
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem('ji_pending_verify_email');
        }
        if (data.user) {
          localStorage.setItem('ji_user', JSON.stringify(data.user));
          window.dispatchEvent(new Event('ji_user_updated'));
        }
        setSuccessMsg('Email verified! Redirecting...');
        const dest = getPostAuthDestination(true);
        router.push(dest);
        router.refresh();
        setTimeout(() => {
          if (typeof window !== 'undefined' && window.location.pathname === '/login') {
            window.location.href = dest;
          }
        }, 600);
      } else {
        setError(data.error || 'Invalid verification code. Please check and try again.');
      }
    } catch {
      setError('Network error while verifying email. Please tap Verify Email again.');
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;
    submittingRef.current = true;
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      if (mode === 'login') {
        const res = await fetchWithWakeRetry(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password }),
        });
        const data = await res.json();
        if (res.ok) {
          completeSession(data);
        } else {
          setError(data.error || 'Invalid credentials. Please try again.');
        }
        return;
      }

      if (mode === 'register') {
        if (password !== confirmPassword) {
          setError('Passwords do not match. Please enter the exact same password in both fields.');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setLoading(false);
          return;
        }
        if (!acceptedTerms) {
          setError('Please read and accept the Terms & Conditions and Privacy Policy.');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setLoading(false);
          return;
        }
        if (turnstileConfigured && !turnstileToken) {
          setError('Please complete the quick security check below before creating your account.');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setLoading(false);
          return;
        }
        const isSellerSignup = accountType === 'seller';
        if (isSellerSignup && jiTrustEnrolled) {
          if (!jiTrustTermsAccepted) {
            setError('Please read and accept the JI Trust Seller Terms & Conditions.');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setLoading(false);
            return;
          }
          if (!payoutBankName.trim() || payoutAccountNumber.trim().length < 10 || !payoutAccountName.trim()) {
            setError('Please enter your Bank Name, 10-digit Account Number, and Account Name for JI Trust payouts.');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setLoading(false);
            return;
          }
        }

        let res: Response;
        if (isSellerSignup && profileImage) {
          const formData = new FormData();
          formData.append('full_name', fullName.trim());
          if (username.trim()) formData.append('username', username.trim().toLowerCase());
          formData.append('email', email.trim());
          formData.append('phone', phone.trim());
          formData.append('password', password);
          formData.append('account_type', 'seller');
          formData.append('accepted_terms', 'true');
          if (referralCode.trim()) formData.append('referral_code', referralCode.trim());
          formData.append('newsletter_subscribed', newsletterSubscribed ? 'true' : 'false');
          if (jiTrustEnrolled) {
            formData.append('ji_trust_enrolled', 'true');
            formData.append('ji_trust_terms_accepted', 'true');
            formData.append('payout_bank_name', payoutBankName.trim());
            formData.append('payout_account_number', payoutAccountNumber.trim());
            formData.append('payout_account_name', payoutAccountName.trim());
          }
          const composedAddress =
            composeShopAddressLabel(shopState, shopLga, shopStreetAddress) || shopAddress.trim();
          if (shopName) formData.append('shop_name', shopName.trim());
          if (shopState) formData.append('shop_state', shopState.trim());
          if (shopLga) formData.append('shop_lga', shopLga.trim());
          if (shopStreetAddress.trim()) {
            formData.append('shop_street_address', shopStreetAddress.trim());
          }
          if (composedAddress) formData.append('shop_address', composedAddress);
          if (shopDescription) formData.append('shop_description', shopDescription.trim());
          formData.append('profile_image', profileImage);
          if (socials.facebook) formData.append('facebook', socials.facebook.trim());
          if (socials.twitter) formData.append('twitter', socials.twitter.trim());
          if (socials.instagram) formData.append('instagram', socials.instagram.trim());
          if (socials.tiktok) formData.append('tiktok', socials.tiktok.trim());
          if (socials.youtube) formData.append('youtube', socials.youtube.trim());
          if (socials.whatsapp) formData.append('whatsapp', socials.whatsapp.trim());
          if (turnstileToken) formData.append('turnstile_token', turnstileToken);

          res = await fetchWithWakeRetry(`${API_URL}/auth/register`, {
            method: 'POST',
            body: formData,
          });
        } else {
          const jsonPayload: Record<string, any> = isSellerSignup
            ? {
                account_type: 'seller',
                full_name: fullName.trim(),
                username: username.trim() ? username.trim().toLowerCase() : undefined,
                email: email.trim(),
                phone: phone.trim(),
                password,
                accepted_terms: true,
                referral_code: referralCode.trim() || undefined,
                newsletter_subscribed: newsletterSubscribed,
                ji_trust_enrolled: jiTrustEnrolled,
                ji_trust_terms_accepted: jiTrustEnrolled ? jiTrustTermsAccepted : false,
                payout_bank_name: jiTrustEnrolled ? payoutBankName.trim() : undefined,
                payout_account_number: jiTrustEnrolled ? payoutAccountNumber.trim() : undefined,
                payout_account_name: jiTrustEnrolled ? payoutAccountName.trim() : undefined,
                shop_name: shopName.trim() || undefined,
                shop_state: shopState.trim() || undefined,
                shop_lga: shopLga.trim() || undefined,
                shop_street_address: shopStreetAddress.trim() || undefined,
                shop_address:
                  composeShopAddressLabel(shopState, shopLga, shopStreetAddress) ||
                  shopAddress.trim() ||
                  undefined,
                shop_description: shopDescription.trim() || undefined,
                facebook: socials.facebook.trim() || undefined,
                twitter: socials.twitter.trim() || undefined,
                instagram: socials.instagram.trim() || undefined,
                tiktok: socials.tiktok.trim() || undefined,
                youtube: socials.youtube.trim() || undefined,
                whatsapp_link: socials.whatsapp.trim() || undefined,
              }
            : {
                account_type: 'buyer',
                full_name: fullName.trim(),
                email: email.trim(),
                phone: phone.trim(),
                password,
                accepted_terms: true,
                referral_code: referralCode.trim() || undefined,
                newsletter_subscribed: newsletterSubscribed,
              };

          if (turnstileToken) {
            jsonPayload.turnstile_token = turnstileToken;
          }

          res = await fetchWithWakeRetry(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(jsonPayload),
          });
        }

        const data = await parseApiResponse(res);

        if (res.ok) {
          localStorage.removeItem('ji_ref_code');
          localStorage.setItem('ji_user', JSON.stringify(data.user));
          localStorage.setItem('ji_token', data.token);
          window.dispatchEvent(new Event('ji_user_updated'));
          setOtpCode('');
          setResendCooldown(30);
          setSuccessMsg(
            accountType === 'seller'
              ? `Seller account created! We sent a 6-digit verification code to ${email}. Enter it below to verify your email.`
              : `Account created! We sent a 6-digit verification code to ${email}. Enter it below to verify your email.`
          );
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('ji_pending_verify_email', email.trim().toLowerCase());
          }
          submittingRef.current = false;
          setLoading(false);
          setMode('verify');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          setTurnstileToken('');
          setTurnstileResetKey((k) => k + 1);
          setError(data.error || 'Registration failed. Please check your details.');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      if (mode === 'verify') {
        submittingRef.current = false;
        setLoading(false);
        await verifyOtpNow(otpCode);
        return;
      }

      if (mode === 'forgot') {
        if (resetStep === 'request') {
          const res = await fetch(`${API_URL}/auth/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
          });
          const data = await res.json();
          if (res.ok) {
            setSuccessMsg(data.message || 'Reset code sent! Check your email inbox.');
            setResetStep('confirm');
          } else {
            setError(data.error || 'Could not send reset code.');
          }
        } else {
          const res = await fetch(`${API_URL}/auth/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, code: otpCode, new_password: newPassword }),
          });
          const data = await res.json();
          if (res.ok) {
            setSuccessMsg(data.message || 'Password updated! Please log in.');
            setMode('login');
            setResetStep('request');
            setPassword('');
          } else {
            setError(data.error || 'Could not reset password.');
          }
        }
      }
    } catch {
      setError('Network error. Is the server waking up? Please try again.');
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const passwordsEntered = password.length > 0 || confirmPassword.length > 0;
  const passwordsMatch = password.length >= 6 && password === confirmPassword;

  return (
    <div className="max-w-md mx-auto py-8 px-4">
      <Link
        href="/"
        onClick={() => {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('ji_redirect_after_login');
            localStorage.removeItem('ji_pending_ad_action');
          }
        }}
        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-brand-orange mb-6 transition"
      >
        <ChevronLeft className="w-4 h-4" /> Back to Home
      </Link>

      <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100">
        <div className="flex justify-center mb-5 pb-4 border-b border-gray-100">
          <Link href="/" aria-label="Home" className="inline-flex items-center hover:opacity-90 transition">
            <BrandLogo placement="login" surface="auto" priority />
          </Link>
        </div>

        {pendingReturnPath && pendingReturnPath.startsWith('/ad/') && (mode === 'login' || mode === 'register') && (
          <div className="mb-4 p-3 rounded-xl bg-orange-50 border border-orange-200/80 text-orange-950 text-xs font-semibold flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
            <span>
              Sign in or create a free account and we&apos;ll bring you straight back to your listing to continue.
            </span>
          </div>
        )}

        {(mode === 'login' || mode === 'register') && (
          <div className="flex border-b border-gray-200 mb-6">
            <button
              onClick={() => {
                setMode('login');
                setError('');
                setSuccessMsg('');
              }}
              type="button"
              className={`flex-1 pb-3 font-semibold text-center transition ${
                mode === 'login'
                  ? 'text-brand-orange border-b-2 border-brand-orange'
                  : 'text-gray-400 border-b-2 border-transparent hover:text-gray-600'
              }`}
            >
              Log In
            </button>
            <button
              onClick={() => {
                setMode('register');
                setError('');
                setSuccessMsg('');
              }}
              type="button"
              className={`flex-1 pb-3 font-semibold text-center transition ${
                mode === 'register'
                  ? 'text-brand-orange border-b-2 border-brand-orange'
                  : 'text-gray-400 border-b-2 border-transparent hover:text-gray-600'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {mode === 'register' && referralCode && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2">
            <span>
              🎁 Invited via referral code <strong>{referralCode}</strong> — verify your email after signup to complete your referral on ji.africa!
            </span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-xs font-bold rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 text-xs font-bold rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {(mode === 'login' || mode === 'register') && hasGoogleClient && (
          <div className="mb-5">
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google Sign-In was cancelled or failed.')}
                shape="rectangular"
                size="large"
                width="100%"
                text={mode === 'login' ? 'signin_with' : 'signup_with'}
              />
            </div>
            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-gray-400 font-semibold">or continue with</span>
              </div>
            </div>
          </div>
        )}

        {/* --- MODE 1: LOGIN --- */}
        {mode === 'login' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                Email, Phone Number, or Username
              </label>
              <input
                type="text"
                placeholder="e.g. aminulive, 08012345678, or email@domain.com"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-gray-500 uppercase">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setResetStep('request');
                    setError('');
                    setSuccessMsg('');
                  }}
                  className="text-xs font-semibold text-brand-orange hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-4 pr-11 py-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex justify-center items-center py-3.5 bg-brand-orange hover:bg-orange-700 text-white font-bold rounded-lg shadow-sm transition disabled:opacity-70"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Log In'}
            </button>
          </form>
        )}

        {/* --- MODE 2: CREATE ACCOUNT (SPLIT USER VS SELLER) --- */}
        {mode === 'register' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Step 1: Account Type Chooser */}
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 mb-2">
                I want to register as:
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setAccountType('buyer');
                    setError('');
                  }}
                  className={`p-3 rounded-xl border text-left transition flex flex-col gap-1 ${
                    accountType === 'buyer'
                      ? 'border-brand-orange bg-orange-50/80 ring-1 ring-brand-orange'
                      : 'border-gray-200 bg-gray-50/60 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <ShoppingBag
                      className={`w-4 h-4 ${
                        accountType === 'buyer' ? 'text-brand-orange' : 'text-gray-500'
                      }`}
                    />
                    <span
                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        accountType === 'buyer' ? 'border-brand-orange' : 'border-gray-300'
                      }`}
                    >
                      {accountType === 'buyer' && (
                        <span className="w-2 h-2 rounded-full bg-brand-orange" />
                      )}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-black ${
                      accountType === 'buyer' ? 'text-gray-900' : 'text-gray-700'
                    }`}
                  >
                    Regular User
                  </span>
                  <span className="text-[10px] text-gray-500 leading-tight">
                    Quick signup to browse, message &amp; buy
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAccountType('seller');
                    setError('');
                  }}
                  className={`p-3 rounded-xl border text-left transition flex flex-col gap-1 ${
                    accountType === 'seller'
                      ? 'border-brand-orange bg-orange-50/80 ring-1 ring-brand-orange'
                      : 'border-gray-200 bg-gray-50/60 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Store
                      className={`w-4 h-4 ${
                        accountType === 'seller' ? 'text-brand-orange' : 'text-gray-500'
                      }`}
                    />
                    <span
                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        accountType === 'seller' ? 'border-brand-orange' : 'border-gray-300'
                      }`}
                    >
                      {accountType === 'seller' && (
                        <span className="w-2 h-2 rounded-full bg-brand-orange" />
                      )}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-black ${
                      accountType === 'seller' ? 'text-gray-900' : 'text-gray-700'
                    }`}
                  >
                    Seller / Shop
                  </span>
                  <span className="text-[10px] text-gray-500 leading-tight">
                    Open a shop, post ads &amp; use JI Trust
                  </span>
                </button>
              </div>
            </div>

            <p className="text-[11px] text-gray-500 bg-gray-50 border border-gray-200/80 rounded-lg px-3 py-2">
              {accountType === 'buyer'
                ? 'Takes 15 seconds. You can add a profile photo or open a shop anytime in Profile Settings.'
                : 'Quick seller setup — add your shop logo, socials, KYC & payout bank later in Profile Settings.'}
            </p>

            <input
              type="text"
              placeholder="Full Name *"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
            />

            {accountType === 'seller' && (
              <>
                <input
                  type="text"
                  placeholder="Shop / Business Name (Optional)"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
                />

                <ShopLocationFields
                  compact
                  label="Shop Location (Optional)"
                  stateValue={shopState}
                  lgaValue={shopLga}
                  streetValue={shopStreetAddress}
                  onStateChange={setShopState}
                  onLgaChange={setShopLga}
                  onStreetChange={setShopStreetAddress}
                  helperText="Used as your default shop address and auto-filled when you post adverts."
                />
              </>
            )}

            <input
              type="tel"
              placeholder="Phone Number (e.g. 08012345678) *"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
            />

            <input
              type="email"
              placeholder="Email Address *"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
            />

            {/* Dual Password Confirmation Fields (Shown for Both Regular Users & Sellers) */}
            <div className="space-y-2.5">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create Password (min 6 characters) *"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-4 pr-11 py-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm Password *"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full pl-4 pr-11 py-3 border rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none transition ${
                    confirmPassword.length > 0
                      ? passwordsMatch
                        ? 'border-emerald-400 focus:border-emerald-500'
                        : 'border-red-300 focus:border-red-500'
                      : 'border-gray-200 focus:border-brand-orange'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 transition"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {passwordsEntered && confirmPassword.length > 0 && (
                <p
                  className={`text-[11px] font-bold flex items-center gap-1 ${
                    passwordsMatch ? 'text-emerald-600' : 'text-red-500'
                  }`}
                >
                  {passwordsMatch ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Passwords match
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5" /> Passwords do not match
                    </>
                  )}
                </p>
              )}
            </div>

            {accountType === 'seller' && (
              <div className="pt-2 border-t border-gray-100 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowOptionalSellerDetails((v) => !v)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 hover:border-brand-orange text-xs font-bold text-gray-700 flex items-center justify-between transition cursor-pointer"
                >
                  <span>Customize shop photo, socials &amp; JI Trust (Optional)</span>
                  <span className="text-[11px] font-black text-brand-orange">
                    {showOptionalSellerDetails ? 'Hide' : 'Add now'}
                  </span>
                </button>

                {showOptionalSellerDetails && (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">
                        Profile / Shop Logo (Optional)
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setProfileImage(e.target.files?.[0] || null)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white cursor-pointer file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-orange-50 file:text-brand-orange"
                      />
                    </div>

                    <div>
                      <input
                        type="text"
                        placeholder="Custom Shop Username (e.g. aminulive)"
                        value={username}
                        onChange={(e) =>
                          setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
                        }
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
                      />
                      <p className="text-[10px] text-gray-400 mt-1">
                        Shop link: <span className="font-semibold text-gray-600">ji.africa/shop/{username || 'yourname'}</span>
                      </p>
                    </div>

                    <textarea
                      placeholder="Short description of your shop/business..."
                      rows={2}
                      value={shopDescription}
                      onChange={(e) => setShopDescription(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
                    />

                    <div className="pt-2 border-t border-gray-100">
                      <p className="text-[11px] font-bold text-gray-700 mb-2">
                        Social Media Handles (Optional)
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Instagram URL"
                          value={socials.instagram}
                          onChange={(e) => setSocials({ ...socials, instagram: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
                        />
                        <input
                          type="text"
                          placeholder="WhatsApp Link (wa.me/)"
                          value={socials.whatsapp}
                          onChange={(e) => setSocials({ ...socials, whatsapp: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
                        />
                        <input
                          type="text"
                          placeholder="Facebook URL"
                          value={socials.facebook}
                          onChange={(e) => setSocials({ ...socials, facebook: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
                        />
                        <input
                          type="text"
                          placeholder="TikTok URL"
                          value={socials.tiktok}
                          onChange={(e) => setSocials({ ...socials, tiktok: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange transition"
                        />
                      </div>
                    </div>

                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                            🛡️ Join JI Trust Escrow Protection (Optional)
                          </p>
                          <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                            Receive secure escrow payments directly to your Nigerian bank account (3% fee on completed sales).
                          </p>
                        </div>
                        <input
                          id="enroll-ji-trust"
                          type="checkbox"
                          checked={jiTrustEnrolled}
                          onChange={(e) => setJiTrustEnrolled(e.target.checked)}
                          className="mt-1 w-4 h-4 accent-emerald-600 cursor-pointer shrink-0"
                        />
                      </div>

                      {jiTrustEnrolled && (
                        <div className="space-y-2 pt-2 border-t border-emerald-200/80">
                          <input
                            type="text"
                            placeholder="Bank Name (e.g. GTBank, Zenith, Access, OPay) *"
                            value={payoutBankName}
                            onChange={(e) => setPayoutBankName(e.target.value)}
                            className="w-full px-3 py-2 border border-emerald-200 rounded-lg text-xs bg-white focus:outline-none focus:border-emerald-600"
                          />
                          <input
                            type="text"
                            maxLength={10}
                            placeholder="10-Digit Account Number *"
                            value={payoutAccountNumber}
                            onChange={(e) => setPayoutAccountNumber(e.target.value.replace(/\D/g, ''))}
                            className="w-full px-3 py-2 border border-emerald-200 rounded-lg text-xs bg-white focus:outline-none focus:border-emerald-600"
                          />
                          <input
                            type="text"
                            placeholder="Account Holder Full Name *"
                            value={payoutAccountName}
                            onChange={(e) => setPayoutAccountName(e.target.value)}
                            className="w-full px-3 py-2 border border-emerald-200 rounded-lg text-xs bg-white focus:outline-none focus:border-emerald-600"
                          />

                          <div className="flex items-start gap-2 pt-1">
                            <input
                              id="accept-ji-trust-terms"
                              type="checkbox"
                              checked={jiTrustTermsAccepted}
                              onChange={(e) => setJiTrustTermsAccepted(e.target.checked)}
                              className="mt-0.5 w-4 h-4 accent-emerald-600 cursor-pointer shrink-0"
                            />
                            <div className="text-[11px] text-emerald-950 leading-relaxed">
                              <label htmlFor="accept-ji-trust-terms" className="cursor-pointer">
                                I agree to the <strong>JI Trust Seller Terms</strong> (3% escrow fee &amp; 72h inspection).
                              </label>
                              <button
                                type="button"
                                onClick={() => setShowJiTrustModal(true)}
                                className="ml-1.5 inline-flex items-center text-[10px] font-black text-emerald-800 bg-white border border-emerald-300 px-2 py-0.5 rounded hover:bg-emerald-100 transition"
                              >
                                Read Terms
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-gray-100 space-y-3">
              <div className="flex items-start gap-2.5 bg-orange-50/70 p-3 rounded-xl border border-orange-100">
                <input
                  id="accept-terms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-brand-orange cursor-pointer shrink-0"
                />
                <div className="text-xs text-gray-700 leading-relaxed">
                  <label htmlFor="accept-terms" className="cursor-pointer">
                    I agree to the{' '}
                    <Link href="/terms" className="text-brand-orange font-bold hover:underline">
                      Terms &amp; Conditions
                    </Link>{' '}
                    and{' '}
                    <Link href="/privacy" className="text-brand-orange font-bold hover:underline">
                      Privacy Policy
                    </Link>
                    , and confirm I will not list prohibited items.
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="ml-2 inline-flex items-center gap-1 text-[11px] font-bold text-gray-900 bg-white border border-gray-200 px-2 py-0.5 rounded hover:border-brand-orange transition"
                  >
                    Read Terms
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-gray-600 cursor-pointer px-1">
                <input
                  type="checkbox"
                  checked={newsletterSubscribed}
                  onChange={(e) => setNewsletterSubscribed(e.target.checked)}
                  className="w-4 h-4 accent-brand-orange cursor-pointer shrink-0"
                />
                <span>Send me weekly Hot Deals &amp; top marketplace offers via email.</span>
              </label>
            </div>

            <TurnstileWidget
              action="register"
              onToken={setTurnstileToken}
              resetKey={turnstileResetKey}
              className="pt-1"
            />

            <button
              type="submit"
              disabled={loading || (confirmPassword.length > 0 && !passwordsMatch)}
              className="w-full mt-2 flex justify-center items-center py-3.5 bg-brand-orange hover:bg-orange-700 text-white font-bold rounded-lg shadow-sm transition disabled:opacity-70"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : accountType === 'seller' ? (
                'Create Seller Account'
              ) : (
                'Create Account'
              )}
            </button>
          </form>
        )}

        {/* --- MODE 3: EMAIL VERIFICATION + RESEND CODE --- */}
        {mode === 'verify' && (
          <form
            key="verify-email-form"
            onSubmit={(e) => {
              e.preventDefault();
              verifyOtpNow(otpCode);
            }}
            className="space-y-4"
          >
            <div className="flex items-center gap-2 text-brand-orange font-bold text-base">
              <MailCheck className="w-5 h-5" />
              <h2>Verify Your Email</h2>
            </div>
            <p className="text-xs text-gray-500">
              Enter or paste the 6-digit code sent to <strong>{email}</strong>. Check your Spam/Junk folder if you do not see it in your inbox.
            </p>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              value={otpCode}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                setOtpCode(digits);
                if (digits.length === 6) {
                  setError('');
                  e.currentTarget.blur();
                  setTimeout(() => verifyOtpNow(digits), 120);
                }
              }}
              onPaste={(e) => {
                e.preventDefault();
                const pasted = e.clipboardData.getData('text') || '';
                const digits = pasted.replace(/\D/g, '').slice(0, 6);
                setOtpCode(digits);
                if (digits.length === 6) {
                  setError('');
                  e.currentTarget.blur();
                  setTimeout(() => verifyOtpNow(digits), 120);
                }
              }}
              placeholder="000000"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg text-center text-xl font-black tracking-[0.4em] bg-gray-50 focus:bg-white focus:border-brand-orange outline-none"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => verifyOtpNow(otpCode)}
              className="w-full py-3.5 bg-brand-orange hover:bg-orange-700 active:scale-[0.99] text-white font-bold rounded-lg transition flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                'Verify Email'
              )}
            </button>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={resendCooldown > 0 || resendingCode}
                onClick={handleResendVerification}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange hover:underline disabled:text-gray-400 disabled:no-underline"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resendingCode ? 'animate-spin' : ''}`} />
                {resendCooldown > 0
                  ? `Resend Code in ${resendCooldown}s`
                  : resendingCode
                  ? 'Sending Code...'
                  : 'Resend Verification Code'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const dest = getPostAuthDestination(true);
                  router.push(dest);
                  router.refresh();
                  setTimeout(() => {
                    if (typeof window !== 'undefined' && window.location.pathname === '/login') {
                      window.location.href = dest;
                    }
                  }, 500);
                }}
                className="text-xs font-semibold text-gray-500 hover:text-gray-800"
              >
                Skip for now &rarr;
              </button>
            </div>
          </form>
        )}

        {/* --- MODE 4: FORGOT / RESET PASSWORD --- */}
        {mode === 'forgot' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 text-gray-900 font-bold text-base">
              <KeyRound className="w-5 h-5 text-brand-orange" />
              <h2>Reset Password</h2>
            </div>

            {resetStep === 'request' ? (
              <>
                <p className="text-xs text-gray-500">
                  Enter the email address linked to your account and we will send you a 6-digit recovery code.
                </p>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Registered Email Address"
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:border-brand-orange outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-brand-orange hover:bg-orange-700 text-white font-bold rounded-lg transition flex items-center justify-center"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Send Recovery Code'}
                </button>
              </>
            ) : (
              <>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-Digit Reset Code"
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg text-center text-lg font-bold tracking-widest bg-gray-50 focus:bg-white focus:border-brand-orange outline-none"
                />
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New Password (min 6 characters)"
                    className="w-full pl-4 pr-11 py-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white focus:outline-none focus:border-brand-orange outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 transition"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-brand-orange hover:bg-orange-700 text-white font-bold rounded-lg transition flex items-center justify-center"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Update Password'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setResetStep('request');
                setError('');
                setSuccessMsg('');
              }}
              className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-brand-orange"
            >
              Back to Log In
            </button>
          </form>
        )}
      </div>

      {/* JI Trust Seller Terms & Conditions Modal */}
      {showJiTrustModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-emerald-200 overflow-hidden text-gray-900">
            <div className="px-5 py-4 bg-emerald-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <ShieldCheck className="w-5 h-5 text-emerald-300" />
                <span>JI Trust Escrow Protection — Seller Terms</span>
              </div>
              <button
                type="button"
                onClick={() => setShowJiTrustModal(false)}
                className="text-emerald-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 max-h-80 overflow-y-auto text-xs text-gray-700 space-y-3 leading-relaxed">
              <p>
                <strong>1. Escrow Holding:</strong> When a buyer pays via JI Trust, ji.africa holds 100% of the item price in escrow until delivery is completed. Never release goods before seeing &quot;Funded&quot; in your Seller Dashboard.
              </p>
              <p>
                <strong>2. Dispatch &amp; 72-Hour Inspection Window:</strong> Once funded, dispatch the item promptly and click <em>Mark Dispatched</em> with waybill/courier details. The buyer has 72 hours after dispatch to inspect and confirm receipt.
              </p>
              <p>
                <strong>3. Automatic Release &amp; 3% Commission:</strong> Upon buyer confirmation—or automatically after 72 hours without an active dispute—ji.africa deducts a <strong>3% JI Trust escrow commission</strong> and disburses the remaining 97% to your registered Nigerian bank account.
              </p>
              <p>
                <strong>4. Dispute Mediation:</strong> If a buyer opens a dispute within the 72-hour window due to non-delivery or material misrepresentation, payout is paused while JI Trust Admins review waybill and listing evidence.
              </p>
            </div>

            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowJiTrustModal(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setJiTrustEnrolled(true);
                  setJiTrustTermsAccepted(true);
                  setShowJiTrustModal(false);
                }}
                className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition"
              >
                Accept JI Trust Terms
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick-Read Terms & Conditions Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-gray-100 overflow-hidden text-gray-900">
            <div className="px-5 py-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <ShieldCheck className="w-5 h-5 text-brand-orange" />
                <span>ji.africa Terms &amp; Marketplace Rules</span>
              </div>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 max-h-80 overflow-y-auto text-xs text-gray-600 space-y-3 leading-relaxed">
              <p>
                <strong>1. Venue Role:</strong> ji.africa provides an online classifieds venue connecting buyers and sellers across Nigeria. Always inspect items in a safe, public place before making payment.
              </p>
              <p>
                <strong>2. Strictly Prohibited Items:</strong> Sellers are strictly forbidden from listing firearms, ammunition, explosives, illicit narcotics, stolen property, counterfeit currency/documents, or hazardous materials. Violations result in immediate account termination and reporting to authorities.
              </p>
              <p>
                <strong>3. Accurate Listings:</strong> All photos, prices, and condition grades (Brand New, Foreign Used/Tokunbo, Nigerian Used) must accurately represent the item.
              </p>
              <p>
                <strong>4. Data &amp; Security (NDPA 2023):</strong> Your contact details are used to display your public shop and send security alerts when new devices access your account.
              </p>
            </div>

            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setAcceptedTerms(true);
                  setShowTermsModal(false);
                }}
                className="px-4 py-2 bg-brand-orange text-white text-xs font-bold rounded-lg hover:bg-orange-700 transition"
              >
                Accept &amp; Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <GoogleAuthWrapper>
      <LoginPageContent />
    </GoogleAuthWrapper>
  );
}