"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  BadgeCheck,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
  ZoomIn,
  ZoomOut,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  FileCheck2,
  Clock,
  KeyRound,
  Building2,
} from 'lucide-react';
import ShopLocationFields, {
  composeShopAddressLabel,
  parseInitialShopLocation,
} from '../components/ShopLocationFields';

const API_URL = 'https://ji-africa-backend.onrender.com/api';

const NIGERIAN_BANKS: Array<{ name: string; code: string }> = [
  { name: 'Access Bank', code: '044' },
  { name: 'Citibank Nigeria', code: '023' },
  { name: 'Ecobank Nigeria', code: '050' },
  { name: 'FCMB', code: '214' },
  { name: 'Fidelity Bank', code: '070' },
  { name: 'First Bank of Nigeria', code: '011' },
  { name: 'Globus Bank', code: '00103' },
  { name: 'GTBank (Guaranty Trust Bank)', code: '058' },
  { name: 'Jaiz Bank', code: '301' },
  { name: 'Keystone Bank', code: '082' },
  { name: 'Kuda Bank', code: '50211' },
  { name: 'Lotus Bank', code: '303' },
  { name: 'Moniepoint MFB', code: '50515' },
  { name: 'OPay', code: '999992' },
  { name: 'PalmPay', code: '999991' },
  { name: 'Polaris Bank', code: '076' },
  { name: 'Providus Bank', code: '101' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'TAJBank', code: '302' },
  { name: 'UBA (United Bank for Africa)', code: '033' },
  { name: 'Union Bank of Nigeria', code: '032' },
  { name: 'Unity Bank', code: '215' },
  { name: 'Wema Bank', code: '035' },
  { name: 'Zenith Bank', code: '057' },
];

function resolveImageUrl(path: string | null | undefined, fallback: string) {
  if (!path) return fallback;
  return path.startsWith('http') || path.startsWith('data:')
    ? path
    : `https://ji-africa-backend.onrender.com${path}`;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Seller KYC Verification State
  const [kycInfo, setKycInfo] = useState<any>(null);
  const [kycDocType, setKycDocType] = useState("NIN Slip");
  const [kycDocNumber, setKycDocNumber] = useState("");
  const [kycFile, setKycFile] = useState<File | null>(null);
  const [submittingKyc, setSubmittingKyc] = useState(false);

  // Inline Email Verification State
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [cooldown, setCooldown] = useState(0);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [shopState, setShopState] = useState('');
  const [shopLga, setShopLga] = useState('');
  const [shopStreetAddress, setShopStreetAddress] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  const [jiTrustEnrolled, setJiTrustEnrolled] = useState(false);
  const [showProfileTrustTerms, setShowProfileTrustTerms] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [payoutBankName, setPayoutBankName] = useState('');
  const [payoutBankCode, setPayoutBankCode] = useState('');
  const [payoutAccountNumber, setPayoutAccountNumber] = useState('');
  const [payoutAccountName, setPayoutAccountName] = useState('');
  const [verifyingBank, setVerifyingBank] = useState(false);
  const [savingCrop, setSavingCrop] = useState(false);

  // Security: Change Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [socials, setSocials] = useState({
    facebook: '',
    twitter: '',
    instagram: '',
    tiktok: '',
    youtube: '',
    whatsapp: '',
  });

  // Previews & Cropped Blobs
  const [profilePreview, setProfilePreview] = useState('https://placehold.co/150x150?text=U');
  const [bannerPreview, setBannerPreview] = useState('https://placehold.co/800x200?text=Banner');
  const [profileBlob, setProfileBlob] = useState<Blob | null>(null);
  const [bannerBlob, setBannerBlob] = useState<Blob | null>(null);

  // Cropper Modal State
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropTarget, setCropTarget] = useState<'profile' | 'banner'>('profile');
  const [rawCropUrl, setRawCropUrl] = useState('');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [imgNatural, setImgNatural] = useState({ w: 0, h: 0 });
  const [frameSize, setFrameSize] = useState({ w: 280, h: 280 });
  const dragStartRef = useRef({ x: 0, y: 0 });
  const activePointerIdRef = useRef<number | null>(null);
  const cropFrameRef = useRef<HTMLDivElement | null>(null);
  const cropImgRef = useRef<HTMLImageElement | null>(null);

  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    const token = localStorage.getItem('ji_token');
    const storedUser = localStorage.getItem('ji_user');
    if (!token || !storedUser) {
      router.push('/login?redirect=%2Fprofile');
      return;
    }

    try {
      const u = JSON.parse(storedUser);
      setUser(u);
      setFullName(u.full_name || '');
      setUsername(u.username || '');
      setShopName(u.shop_name || '');
      setPhone(u.phone || '');
      const parsedStoredLoc = parseInitialShopLocation(u);
      setShopState(parsedStoredLoc.state);
      setShopLga(parsedStoredLoc.lga);
      setShopStreetAddress(parsedStoredLoc.street);
      setShopAddress(u.shop_address || '');
      setShopDescription(u.shop_description || '');
      setJiTrustEnrolled(Boolean(u.ji_trust_enrolled || (u.payout_bank_name && u.payout_account_number)));
      setPayoutBankName(u.payout_bank_name || '');
      const initialMatchedBank = NIGERIAN_BANKS.find(
        (b) => b.name.toLowerCase() === String(u.payout_bank_name || '').toLowerCase()
      );
      if (initialMatchedBank) setPayoutBankCode(initialMatchedBank.code);
      setPayoutAccountNumber(u.payout_account_number || '');
      setPayoutAccountName(u.payout_account_name || '');
      setSocials({
        facebook: u.facebook || '',
        twitter: u.twitter || '',
        instagram: u.instagram || '',
        tiktok: u.tiktok || '',
        youtube: u.youtube || '',
        whatsapp: u.whatsapp_link || u.whatsapp || '',
      });
      setProfilePreview(resolveImageUrl(u.profile_image, 'https://placehold.co/150x150?text=U'));
      setBannerPreview(resolveImageUrl(u.shop_image, 'https://placehold.co/800x200?text=Banner'));
      fetch(`${API_URL}/users/profile`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.user) {
            const fresh = d.user;
            setUser(fresh);
            setFullName(fresh.full_name || '');
            setUsername(fresh.username || '');
            setShopName(fresh.shop_name || '');
            setPhone(fresh.phone || '');
            const parsedFreshLoc = parseInitialShopLocation(fresh);
            setShopState(parsedFreshLoc.state);
            setShopLga(parsedFreshLoc.lga);
            setShopStreetAddress(parsedFreshLoc.street);
            setShopAddress(fresh.shop_address || '');
            setShopDescription(fresh.shop_description || '');
            setJiTrustEnrolled(Boolean(fresh.ji_trust_enrolled || (fresh.payout_bank_name && fresh.payout_account_number)));
            setPayoutBankName(fresh.payout_bank_name || '');
            const matchedBank = NIGERIAN_BANKS.find(
              (b) => b.name.toLowerCase() === String(fresh.payout_bank_name || '').toLowerCase()
            );
            if (matchedBank) setPayoutBankCode(matchedBank.code);
            setPayoutAccountNumber(fresh.payout_account_number || '');
            setPayoutAccountName(fresh.payout_account_name || '');
            setSocials({
              facebook: fresh.facebook || '',
              twitter: fresh.twitter || '',
              instagram: fresh.instagram || '',
              tiktok: fresh.tiktok || '',
              youtube: fresh.youtube || '',
              whatsapp: fresh.whatsapp_link || fresh.whatsapp || '',
            });
            setProfilePreview(resolveImageUrl(fresh.profile_image, 'https://placehold.co/150x150?text=U'));
            setBannerPreview(resolveImageUrl(fresh.shop_image, 'https://placehold.co/800x200?text=Banner'));
            localStorage.setItem('ji_user', JSON.stringify(fresh));
          }
        })
        .catch(() => {});

      fetch(`${API_URL}/users/kyc`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.kyc) {
            setKycInfo(d.kyc);
            if (d.kyc.kyc_doc_type) setKycDocType(d.kyc.kyc_doc_type);
            if (d.kyc.kyc_doc_number) setKycDocNumber(d.kyc.kyc_doc_number);
          }
        })
        .catch(() => {});
    } catch {
      router.push('/login?redirect=%2Fprofile');
    }
  }, [router]);

  // Measure actual inner crop frame on open & resize (keeps preview and canvas identical)
  useEffect(() => {
    if (!cropModalOpen) return;
    const el = cropFrameRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setFrameSize({ w: el.clientWidth, h: el.clientHeight });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cropModalOpen, cropTarget]);

  // Catch already-decoded blob images if onLoad fires before ref attaches
  useEffect(() => {
    if (!cropModalOpen || !rawCropUrl) return;
    const img = cropImgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setImgNatural({ w: img.naturalWidth, h: img.naturalHeight });
    }
  }, [cropModalOpen, rawCropUrl]);

  const closeCropModal = () => {
    setCropModalOpen(false);
    setDragging(false);
    activePointerIdRef.current = null;
    if (rawCropUrl) {
      URL.revokeObjectURL(rawCropUrl);
      setRawCropUrl('');
    }
  };

  // Use contain (Math.min) as 1x baseline so BOTH profile and shop banner import the whole image
  const ready =
    imgNatural.w > 0 && imgNatural.h > 0 && frameSize.w > 0 && frameSize.h > 0;
  const containScale = ready
    ? Math.min(frameSize.w / imgNatural.w, frameSize.h / imgNatural.h)
    : 1;
  const coverScale = ready
    ? Math.max(frameSize.w / imgNatural.w, frameSize.h / imgNatural.h)
    : 1;
  const coverRatio = ready ? Math.max(1, coverScale / containScale) : 1;
  const minZoom = 0.6;
  const maxZoom = Math.min(12, Math.max(4, Math.ceil(coverRatio * 2.5 * 10) / 10));

  const baseW = ready ? imgNatural.w * containScale : frameSize.w;
  const baseH = ready ? imgNatural.h * containScale : frameSize.h;

  // Math.abs allows dragging cleanly both when zoomed out (< frame) and zoomed in (> frame)
  const clampOffset = (nextX: number, nextY: number, z: number) => {
    if (!ready) return { x: 0, y: 0 };
    const maxX = Math.abs(baseW * z - frameSize.w) / 2;
    const maxY = Math.abs(baseH * z - frameSize.h) / 2;
    return {
      x: Math.min(maxX, Math.max(-maxX, nextX)),
      y: Math.min(maxY, Math.max(-maxY, nextY)),
    };
  };

  const safeOffset = clampOffset(offset.x, offset.y, zoom);

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.min(maxZoom, Math.max(minZoom, nextZoom));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handleFitWhole = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleFillFrame = () => {
    setZoom(Math.min(maxZoom, coverRatio));
    setOffset({ x: 0, y: 0 });
  };

  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== null || !ready) return;
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    setDragging(true);
    dragStartRef.current = { x: e.clientX - safeOffset.x, y: e.clientY - safeOffset.y };
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || activePointerIdRef.current !== e.pointerId) return;
    const rawX = e.clientX - dragStartRef.current.x;
    const rawY = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(rawX, rawY, zoom));
  };

  const handleCropPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
    activePointerIdRef.current = null;
    setDragging(false);
  };

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kycFile && !kycInfo?.kyc_doc_url) {
      notify("Please attach a clear photo or scan of your ID or CAC document.", "error");
      return;
    }
    setSubmittingKyc(true);
    try {
      const token = localStorage.getItem("ji_token") || "";
      const fd = new FormData();
      fd.append("kyc_doc_type", kycDocType);
      fd.append("kyc_doc_number", kycDocNumber);
      if (kycFile) fd.append("kyc_document", kycFile);

      const res = await fetch(`${API_URL}/users/kyc`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.kyc) {
        setKycInfo(data.kyc);
        setKycFile(null);
        notify(data.message || "KYC submitted for review!", "success");
      } else {
        notify(data.error || "Could not submit KYC document.", "error");
      }
    } catch {
      notify("Network error submitting KYC.", "error");
    } finally {
      setSubmittingKyc(false);
    }
  };

  const handleSendVerificationCode = async () => {
    if (!user?.email || sendingOtp || cooldown > 0) return;
    setSendingOtp(true);
    try {
      const res = await fetch(`${API_URL}/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email }),
      });
      const data = await res.json();
      if (res.ok) {
        setOtpSent(true);
        setCooldown(30);
        notify(`6-digit code sent to ${user.email}`, 'success');
      } else {
        notify(data.error || 'Could not send verification code.', 'error');
      }
    } catch {
      notify('Network error while sending code.', 'error');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleConfirmEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email || otpInput.length !== 6 || verifyingOtp) return;
    setVerifyingOtp(true);
    try {
      const res = await fetch(`${API_URL}/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, code: otpInput }),
      });
      const data = await res.json();
      if (res.ok) {
        const updatedUser = data.user ? data.user : { ...user, is_email_verified: true };
        setUser(updatedUser);
        localStorage.setItem('ji_user', JSON.stringify(updatedUser));
        window.dispatchEvent(new Event('ji_user_updated'));
        setOtpSent(false);
        setOtpInput('');
        notify('Email verified! Your Email Verified trust badge is now active.', 'success');
      } else {
        notify(data.error || 'Invalid verification code.', 'error');
      }
    } catch {
      notify('Network error while verifying email.', 'error');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, target: 'profile' | 'banner') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (rawCropUrl) URL.revokeObjectURL(rawCropUrl);
    setCropTarget(target);
    setRawCropUrl(URL.createObjectURL(file));
    setImgNatural({ w: 0, h: 0 });
    setFrameSize(target === 'profile' ? { w: 280, h: 280 } : { w: 560, h: 140 });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setCropModalOpen(true);
    e.target.value = '';
  };

  const confirmCrop = () => {
    const img = cropImgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    const el = cropFrameRef.current;
    const actualFrameW = el && el.clientWidth > 0 ? el.clientWidth : frameSize.w;
    const actualFrameH = el && el.clientHeight > 0 ? el.clientHeight : frameSize.h;

    const outW = cropTarget === 'profile' ? 400 : 1200;
    const outH = cropTarget === 'profile' ? 400 : 300;

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scaleBase = Math.min(actualFrameW / img.naturalWidth, actualFrameH / img.naturalHeight);
    const totalScale = scaleBase * zoom;
    const drawnW = img.naturalWidth * totalScale;
    const drawnH = img.naturalHeight * totalScale;

    const maxX = Math.abs(drawnW - actualFrameW) / 2;
    const maxY = Math.abs(drawnH - actualFrameH) / 2;
    const clampedX = Math.min(maxX, Math.max(-maxX, offset.x));
    const clampedY = Math.min(maxY, Math.max(-maxY, offset.y));

    const imgLeftInFrame = (actualFrameW - drawnW) / 2 + clampedX;
    const imgTopInFrame = (actualFrameH - drawnH) / 2 + clampedY;

    const ratioX = outW / actualFrameW;
    const ratioY = outH / actualFrameH;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(
      img,
      imgLeftInFrame * ratioX,
      imgTopInFrame * ratioY,
      drawnW * ratioX,
      drawnH * ratioY
    );

    canvas.toBlob(
      async (blob) => {
        if (!blob) return;
        const previewUrl = URL.createObjectURL(blob);
        if (cropTarget === 'profile') {
          setProfileBlob(blob);
          setProfilePreview(previewUrl);
        } else {
          setBannerBlob(blob);
          setBannerPreview(previewUrl);
        }

        // Upload cropped photo immediately so "Crop & Save" never gets lost if user leaves the page
        const token = localStorage.getItem('ji_token');
        if (token) {
          setSavingCrop(true);
          try {
            const fd = new FormData();
            if (cropTarget === 'profile') {
              fd.append('profile_image', blob, 'profile.jpg');
            } else {
              fd.append('shop_image', blob, 'banner.jpg');
            }
            const res = await fetch(`${API_URL}/users/profile`, {
              method: 'PUT',
              headers: { Authorization: `Bearer ${token}` },
              body: fd,
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.user) {
              setUser(data.user);
              if (cropTarget === 'profile') {
                setProfileBlob(null);
                setProfilePreview(resolveImageUrl(data.user.profile_image, previewUrl));
              } else {
                setBannerBlob(null);
                setBannerPreview(resolveImageUrl(data.user.shop_image, previewUrl));
              }
              localStorage.setItem('ji_user', JSON.stringify(data.user));
              window.dispatchEvent(new Event('ji_user_updated'));
              notify(
                cropTarget === 'profile'
                  ? 'Profile photo saved!'
                  : 'Shop banner saved!',
                'success'
              );
            }
          } catch {
            notify('Cropped locally — click Save Changes below to upload.', 'error');
          } finally {
            setSavingCrop(false);
          }
        }
        closeCropModal();
      },
      'image/jpeg',
      0.9
    );
  };

  const handleVerifyBankAccount = async () => {
    const cleanNum = payoutAccountNumber.replace(/\D/g, '');
    if (cleanNum.length !== 10) {
      notify('Enter a valid 10-digit account number first.', 'error');
      return;
    }
    if (!payoutBankCode) {
      notify('Select your bank from the dropdown to verify your account name.', 'error');
      return;
    }
    const token = localStorage.getItem('ji_token');
    if (!token) return;
    setVerifyingBank(true);
    try {
      const res = await fetch(`${API_URL}/users/verify-bank`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          account_number: cleanNum,
          bank_code: payoutBankCode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.account_name) {
        setPayoutAccountName(data.account_name);
        notify(`Verified: ${data.account_name}`, 'success');
      } else {
        notify(data.error || 'Could not verify bank account.', 'error');
      }
    } catch {
      notify('Network error verifying bank account.', 'error');
    } finally {
      setVerifyingBank(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPasswordInput.length < 6) {
      notify('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPasswordInput !== confirmNewPassword) {
      notify('New passwords do not match.', 'error');
      return;
    }
    const token = localStorage.getItem('ji_token');
    if (!token) return;
    setChangingPassword(true);
    try {
      const res = await fetch(`${API_URL}/auth/change-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPasswordInput,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.token) {
          localStorage.setItem('ji_token', data.token);
        }
        setCurrentPassword('');
        setNewPasswordInput('');
        setConfirmNewPassword('');
        notify(data.message || 'Password updated! Other sessions signed out.', 'success');
      } else {
        notify(data.error || 'Could not update password.', 'error');
      }
    } catch {
      notify('Network error updating password.', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const token = localStorage.getItem('ji_token');

    const formData = new FormData();
    formData.append('full_name', fullName);
    formData.append('username', username.trim().toLowerCase());
    formData.append('shop_name', shopName);
    const composedAddr =
      composeShopAddressLabel(shopState, shopLga, shopStreetAddress) || shopAddress;
    formData.append('phone', phone);
    formData.append('shop_state', shopState);
    formData.append('shop_lga', shopLga);
    formData.append('shop_street_address', shopStreetAddress.trim());
    formData.append('shop_address', composedAddr);
    formData.append('shop_description', shopDescription);
    formData.append('ji_trust_enrolled', jiTrustEnrolled ? 'true' : 'false');
    formData.append('payout_bank_name', payoutBankName);
    formData.append('payout_account_number', payoutAccountNumber);
    formData.append('payout_account_name', payoutAccountName);

    formData.append('facebook', socials.facebook);
    formData.append('twitter', socials.twitter);
    formData.append('instagram', socials.instagram);
    formData.append('tiktok', socials.tiktok);
    formData.append('youtube', socials.youtube);
    formData.append('whatsapp_link', socials.whatsapp);

    if (profileBlob) {
      formData.append('profile_image', profileBlob, 'profile.jpg');
    }
    if (bannerBlob) {
      formData.append('shop_image', bannerBlob, 'banner.jpg');
    }

    try {
      const res = await fetch(`${API_URL}/users/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.user) {
        setProfileBlob(null);
        setBannerBlob(null);
        setUser(data.user);
        setUsername(data.user.username || '');
        localStorage.setItem('ji_user', JSON.stringify(data.user));
        window.dispatchEvent(new Event('ji_user_updated'));
        notify('Profile updated successfully!', 'success');
      } else {
        notify(data.error || 'Failed to update profile', 'error');
      }
    } catch {
      notify('Server error', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-orange" />
      </div>
    );
  }

  const shopSlug = user.username || user.id;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-xs font-bold text-white ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-gray-900'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-brand-orange" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-800 transition"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>

      {/* Unverified Email Action Prompt */}
      {!user.is_email_verified && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
              <MailCheck className="w-4 h-4 text-brand-orange shrink-0" />
              <span>Verify your email address to unlock your Email Verified trust badge</span>
            </div>
            <p className="text-xs text-amber-800">
              We&apos;ll send a 6-digit verification code to <strong>{user.email}</strong>.
            </p>
          </div>

          {!otpSent ? (
            <button
              type="button"
              onClick={handleSendVerificationCode}
              disabled={sendingOtp}
              className="px-4 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-xs font-bold shadow-sm transition inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
            >
              {sendingOtp && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {sendingOtp ? 'Sending Code...' : 'Send 6-Digit Code'}
            </button>
          ) : (
            <form onSubmit={handleConfirmEmailOtp} className="flex items-center gap-2 shrink-0">
              <input
                type="text"
                maxLength={6}
                required
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-28 px-3 py-2 bg-white border border-amber-300 rounded-lg text-center text-sm font-black tracking-widest outline-none focus:border-brand-orange"
              />
              <button
                type="submit"
                disabled={verifyingOtp || otpInput.length !== 6}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition disabled:opacity-60"
              >
                {verifyingOtp ? 'Verifying...' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || sendingOtp}
                onClick={handleSendVerificationCode}
                title="Resend code"
                className="p-2 text-amber-800 hover:text-brand-orange disabled:opacity-40"
              >
                <RefreshCw className={`w-4 h-4 ${sendingOtp ? 'animate-spin' : ''}`} />
              </button>
            </form>
          )}
        </div>
      )}

      {/* Top Profile Header Card */}
      <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-sm flex items-center gap-6 relative overflow-hidden">
        {user.is_verified && (
          <div className="absolute -right-10 top-5 bg-blue-500 text-white text-xs font-bold px-10 py-1 rotate-45 shadow-sm">
            VERIFIED
          </div>
        )}
        <div className="w-20 h-20 bg-orange-100 text-orange-700 rounded-full overflow-hidden border-2 border-orange-200 shrink-0">
          <img src={profilePreview} alt={user.full_name} className="w-full h-full object-cover" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex flex-wrap items-center gap-2">
            <span>{user.full_name}</span>
            {user.is_verified && <BadgeCheck className="w-5 h-5 text-blue-500" />}
            {user.is_email_verified && (
              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Email Verified
              </span>
            )}
            {jiTrustEnrolled && (
              <span className="inline-flex items-center gap-1 bg-emerald-600 text-white px-2.5 py-0.5 rounded-full text-[11px] font-black shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5" /> JI Trust Seller
              </span>
            )}
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {user.email} {user.username ? `• @${user.username}` : ''}
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <Link
              href="/dashboard/seller"
              className="px-4 py-2 bg-gray-900 text-white rounded-lg text-xs font-bold shadow transition hover:bg-gray-800"
            >
              My Dashboard
            </Link>
            <Link
              href={`/shop/${shopSlug}`}
              className="px-4 py-2 bg-white border border-gray-200 text-gray-800 rounded-lg text-xs font-bold shadow-sm transition hover:bg-gray-50"
            >
              View My Shop
            </Link>
          </div>
        </div>
      </div>

      {/* Seller KYC Verification Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div>
            <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              Seller Identity &amp; Business Verification (KYC)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Earn the blue Verified Seller badge across your shop and adverts to build instant buyer trust.
            </p>
          </div>
          {user.is_verified || kycInfo?.kyc_status === "verified" ? (
            <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full text-xs font-black">
              <BadgeCheck className="w-4 h-4" /> Verified Seller
            </span>
          ) : kycInfo?.kyc_status === "pending" ? (
            <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-full text-xs font-bold">
              <Clock className="w-3.5 h-3.5" /> Under Admin Review
            </span>
          ) : kycInfo?.kyc_status === "rejected" ? (
            <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-full text-xs font-bold">
              <AlertCircle className="w-3.5 h-3.5" /> Resubmission Needed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs font-bold">
              Not Verified
            </span>
          )}
        </div>

        {kycInfo?.kyc_status === "rejected" && kycInfo?.kyc_rejection_reason && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 font-medium">
            <strong>Moderator Note:</strong> {kycInfo.kyc_rejection_reason}
          </div>
        )}

        {user.is_verified || kycInfo?.kyc_status === "verified" ? (
          <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-4 text-xs text-blue-900 flex items-center gap-3">
            <FileCheck2 className="w-5 h-5 text-blue-600 shrink-0" />
            <div>
              <p className="font-bold">Your seller identity is verified!</p>
              <p className="text-blue-700 mt-0.5">
                Document on file: {kycInfo?.kyc_doc_type || "Government ID / Business Registration"}.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleKycSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                Document Type
              </label>
              <select
                value={kycDocType}
                onChange={(e) => setKycDocType(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange"
              >
                <option value="NIN Slip">NIN Slip / National ID</option>
                <option value="CAC Business Certificate">CAC Business Certificate</option>
                <option value="International Passport">International Passport</option>
                <option value="Driver's License">Driver&apos;s License</option>
                <option value="Voter's Card">Permanent Voter&apos;s Card</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                ID / RC Number (Optional)
              </label>
              <input
                type="text"
                value={kycDocNumber}
                onChange={(e) => setKycDocNumber(e.target.value)}
                placeholder="e.g. RC123456 or NIN"
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                Upload Document Photo
              </label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setKycFile(e.target.files?.[0] || null)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs cursor-pointer file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
              />
            </div>

            <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-gray-400">
                Accepted formats: JPG, PNG, WebP, or PDF. Stored securely for admin verification only.
              </p>
              <button
                type="submit"
                disabled={submittingKyc}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition inline-flex items-center gap-2 disabled:opacity-60"
              >
                {submittingKyc && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {kycInfo?.kyc_status === "pending" ? "Update KYC Document" : "Submit for Verification"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Profile & Shop Settings Form */}
      <form
        onSubmit={handleProfileUpdate}
        className="bg-white rounded-2xl p-8 border border-gray-200 shadow-sm space-y-6"
      >
        <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-2">
          Shop Presentation
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-2">
              Update Profile Photo
            </label>
            <img
              src={profilePreview}
              alt="Profile Preview"
              className="w-16 h-16 rounded-full object-cover mb-2 border border-gray-200 bg-gray-900"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileSelect(e, 'profile')}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs cursor-pointer file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-orange-50 file:text-brand-orange"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-2">
              Update Shop Banner Image
            </label>
            <img
              src={bannerPreview}
              alt="Banner Preview"
              className="w-full aspect-[4/1] rounded-lg object-cover mb-2 border border-gray-200 bg-gray-900"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileSelect(e, 'banner')}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs cursor-pointer file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-orange-50 file:text-brand-orange"
            />
          </div>
        </div>

        <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-2 pt-4">
          Profile Settings
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Custom Shop Username
            </label>
            <input
              type="text"
              placeholder="e.g. aminulive"
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
              }
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Shop URL: <span className="font-semibold text-gray-600">www.ji.africa/shop/{username || user.id}</span>
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Shop Name (Optional)
            </label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Phone Number
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Email (Read Only)
            </label>
            <input
              type="email"
              value={user.email || ''}
              disabled
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-500 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <ShopLocationFields
              label="Shop Location (State, LGA & Street Address)"
              stateValue={shopState}
              lgaValue={shopLga}
              streetValue={shopStreetAddress}
              onStateChange={setShopState}
              onLgaChange={setShopLga}
              onStreetChange={setShopStreetAddress}
              helperText="Buyers see your shop location on your storefront, and your State & LGA auto-fill as the primary location when posting new adverts."
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Shop Description
            </label>
            <textarea
              rows={3}
              value={shopDescription}
              onChange={(e) => setShopDescription(e.target.value)}
              placeholder="Tell buyers what you sell..."
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
            ></textarea>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2 pt-4">
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            🛡️ JI Trust Escrow Protection &amp; Payout Bank Account
          </h3>
          {(() => {
            const isVerifiedSeller = Boolean(
              user?.is_verified ||
                kycInfo?.is_verified ||
                kycInfo?.kyc_status === 'verified' ||
                ['admin', 'super_admin'].includes(String(user?.role || '').toLowerCase())
            );
            const isRevoked = String(kycInfo?.kyc_status || '').toLowerCase() === 'revoked';
            return (
              <label
                className={`inline-flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg border ${
                  isRevoked
                    ? 'text-red-700 bg-red-50 border-red-200 cursor-not-allowed opacity-80'
                    : isVerifiedSeller
                    ? 'text-emerald-800 bg-emerald-50 border-emerald-200 cursor-pointer'
                    : 'text-gray-500 bg-gray-100 border-gray-200 cursor-not-allowed'
                }`}
              >
                <input
                  type="checkbox"
                  disabled={!isVerifiedSeller || isRevoked}
                  checked={isVerifiedSeller && !isRevoked && jiTrustEnrolled}
                  onChange={(e) => setJiTrustEnrolled(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 disabled:opacity-50"
                />
                <span>
                  {isRevoked
                    ? 'JI Trust Revoked by Admin'
                    : isVerifiedSeller
                    ? 'Accept JI Trust Escrow on My Shop'
                    : 'Complete Seller KYC Above to Unlock JI Trust'}
                </span>
              </label>
            );
          })()}
        </div>
        <p className="text-xs text-gray-500 -mt-3">
          Verified Sellers can enable JI Trust Escrow so buyers pay safely through ji.africa and funds settle directly to your 10-digit Nigerian bank account after delivery confirmation.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Bank Name
            </label>
            <select
              value={payoutBankCode}
              onChange={(e) => {
                const code = e.target.value;
                setPayoutBankCode(code);
                const found = NIGERIAN_BANKS.find((b) => b.code === code);
                if (found) setPayoutBankName(found.name);
              }}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-brand-orange mb-1.5"
            >
              <option value="">Select Nigerian Bank...</option>
              {NIGERIAN_BANKS.map((bank) => (
                <option key={bank.code} value={bank.code}>
                  {bank.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Or type bank name manually"
              value={payoutBankName}
              onChange={(e) => setPayoutBankName(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Account Number (10 Digits)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                maxLength={10}
                placeholder="0123456789"
                value={payoutAccountNumber}
                onChange={(e) => setPayoutAccountNumber(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
              />
              <button
                type="button"
                disabled={verifyingBank || payoutAccountNumber.length !== 10 || !payoutBankCode}
                onClick={handleVerifyBankAccount}
                className="px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-black transition shrink-0 inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                title="Verify 10-digit NUBAN account via Paystack"
              >
                {verifyingBank ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Building2 className="w-3.5 h-3.5" />
                )}
                Verify
              </button>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Account Name
            </label>
            <input
              type="text"
              placeholder="Auto-fills on Verify or type manually"
              value={payoutAccountName}
              onChange={(e) => setPayoutAccountName(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
            />
          </div>
        </div>

        <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-2 pt-4">
          Social Media Handles (Optional)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Facebook URL"
            value={socials.facebook}
            onChange={(e) => setSocials({ ...socials, facebook: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
          />
          <input
            type="text"
            placeholder="X (Twitter) URL"
            value={socials.twitter}
            onChange={(e) => setSocials({ ...socials, twitter: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
          />
          <input
            type="text"
            placeholder="Instagram URL"
            value={socials.instagram}
            onChange={(e) => setSocials({ ...socials, instagram: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
          />
          <input
            type="text"
            placeholder="TikTok URL"
            value={socials.tiktok}
            onChange={(e) => setSocials({ ...socials, tiktok: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
          />
          <input
            type="text"
            placeholder="YouTube Channel URL"
            value={socials.youtube}
            onChange={(e) => setSocials({ ...socials, youtube: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
          />
          <input
            type="text"
            placeholder="WhatsApp Link (wa.me/)"
            value={socials.whatsapp}
            onChange={(e) => setSocials({ ...socials, whatsapp: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-brand-orange"
          />
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-brand-orange hover:bg-orange-700 text-white rounded-xl text-sm font-bold shadow-md transition flex items-center gap-2 disabled:opacity-70"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>

      {/* Security: Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-4"
      >
        <div className="border-b border-gray-100 pb-3">
          <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
            <KeyRound className="w-5 h-5 text-brand-orange" />
            Security &amp; Password
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Update your password anytime. Changing your password automatically signs out older sessions on other devices.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              New Password (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPasswordInput}
              onChange={(e) => setNewPasswordInput(e.target.value)}
              placeholder="New password"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Repeat new password"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-brand-orange"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={changingPassword || !currentPassword || newPasswordInput.length < 6}
            className="px-5 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-bold shadow-sm transition inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {changingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Update Password
          </button>
        </div>
      </form>

      {/* Self-Service Account Deletion (Apple App Store 5.1.1(v) & NDPA Compliance) */}
      {String(user?.role || '').toLowerCase() !== 'super_admin' && (
        <div className="bg-white rounded-2xl border border-red-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-red-700">Delete Account</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Permanently deactivate your account, hide all listings, and anonymize your personal profile data.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText('');
              setShowDeleteModal(true);
            }}
            className="px-4 py-2 rounded-xl border border-red-300 text-red-700 hover:bg-red-600 hover:text-white text-xs font-bold transition shrink-0 cursor-pointer"
          >
            Delete My Account
          </button>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-red-200 text-gray-900">
            <div className="p-4 bg-red-600 text-white flex items-center justify-between">
              <h3 className="font-black text-sm">Permanently Delete Account</h3>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="text-red-100 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-gray-600 leading-relaxed">
                This action is permanent. All your listings will be hidden and your personal profile information will be removed. Accounts with active or disputed JI Trust Escrow orders must settle them first.
              </p>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                  Type DELETE to confirm
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-xs font-bold outline-none focus:border-red-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingAccount || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                  onClick={async () => {
                    const token = localStorage.getItem('ji_token');
                    if (!token) return;
                    setDeletingAccount(true);
                    try {
                      const res = await fetch(`${API_URL}/users/me`, {
                        method: 'DELETE',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({ confirm: 'DELETE' }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (res.ok) {
                        localStorage.removeItem('ji_token');
                        localStorage.removeItem('ji_user');
                        window.dispatchEvent(new Event('ji_user_updated'));
                        router.push('/');
                      } else {
                        notify(data.error || 'Could not delete account.', 'error');
                      }
                    } catch {
                      notify('Network error deleting account.', 'error');
                    } finally {
                      setDeletingAccount(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {deletingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Permanently Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Adjust Image Cropper Modal */}
      {cropModalOpen && (
        <div className="fixed inset-0 bg-gray-900/90 backdrop-blur-sm z-[60] flex flex-col items-center justify-center p-4">
          <div className="bg-gray-950 w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl relative flex flex-col">
            <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900 text-white">
              <h3 className="font-bold">
                Adjust Image ({cropTarget === 'profile' ? '1:1 Square' : '4:1 Banner'})
              </h3>
              <button
                type="button"
                onClick={closeCropModal}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 sm:p-6 bg-black flex flex-col items-center justify-center gap-4 select-none">
              <p className="text-[11px] text-gray-400 text-center">
                Drag image to reposition • Zoom in or out to fit the frame
              </p>

              <div
                ref={cropFrameRef}
                onPointerDown={handleCropPointerDown}
                onPointerMove={handleCropPointerMove}
                onPointerUp={handleCropPointerEnd}
                onPointerCancel={handleCropPointerEnd}
                className={`relative overflow-hidden border-2 border-brand-orange bg-gray-900 cursor-grab active:cursor-grabbing rounded-lg touch-none select-none ${
                  cropTarget === 'profile'
                    ? 'w-[280px] h-[280px]'
                    : 'w-full max-w-[560px] aspect-[4/1]'
                }`}
              >
                <img
                  ref={cropImgRef}
                  src={rawCropUrl}
                  alt="Crop target"
                  draggable={false}
                  onLoad={(e) => {
                    const el = e.currentTarget;
                    if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                      setImgNatural({ w: el.naturalWidth, h: el.naturalHeight });
                    }
                  }}
                  style={{
                    width: `${baseW}px`,
                    height: `${baseH}px`,
                    opacity: ready ? 1 : 0,
                    transform: `translate(calc(-50% + ${safeOffset.x}px), calc(-50% + ${safeOffset.y}px)) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="absolute left-1/2 top-1/2 max-w-none max-h-none pointer-events-none select-none"
                />
                {cropTarget === 'profile' && (
                  <div className="absolute inset-0 rounded-full border border-white/40 pointer-events-none" />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleFitWhole}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                    Math.abs(zoom - 1) < 0.05
                      ? 'bg-brand-orange border-brand-orange text-white'
                      : 'bg-gray-900 border-gray-700 text-gray-300 hover:border-gray-500'
                  }`}
                >
                  Fit Whole
                </button>
                <button
                  type="button"
                  onClick={handleFillFrame}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                    Math.abs(zoom - Math.min(maxZoom, coverRatio)) < 0.05 && coverRatio > 1.02
                      ? 'bg-brand-orange border-brand-orange text-white'
                      : 'bg-gray-900 border-gray-700 text-gray-300 hover:border-gray-500'
                  }`}
                >
                  Fill Frame
                </button>
              </div>

              <div className="flex items-center gap-3 w-full max-w-xs text-white">
                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom - 0.2)}
                  aria-label="Zoom out"
                  className="p-1 text-gray-400 hover:text-white transition"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min={minZoom}
                  max={maxZoom}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                  className="flex-1 accent-brand-orange"
                />
                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom + 0.2)}
                  aria-label="Zoom in"
                  className="p-1 text-gray-400 hover:text-white transition"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 border-t border-gray-800 bg-gray-900 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeCropModal}
                className="px-5 py-2.5 rounded-lg text-sm font-bold text-gray-300 hover:bg-gray-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingCrop}
                onClick={confirmCrop}
                className="px-5 py-2.5 rounded-lg text-sm font-bold bg-brand-orange hover:bg-orange-700 text-white shadow-sm transition inline-flex items-center gap-2 disabled:opacity-60"
              >
                {savingCrop && <Loader2 className="w-4 h-4 animate-spin" />}
                {savingCrop ? 'Saving...' : 'Crop & Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showProfileTrustTerms && (
        <div className="fixed inset-0 bg-gray-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl border border-emerald-200 text-gray-900">
            <div className="p-4 bg-emerald-900 text-white flex items-center justify-between">
              <h3 className="font-black text-sm">JI Trust Seller Agreement &amp; Terms</h3>
              <button
                type="button"
                onClick={() => setShowProfileTrustTerms(false)}
                className="text-emerald-200 hover:text-white text-xs font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-gray-700 leading-relaxed max-h-[70vh] overflow-y-auto">
              <p><strong>1. Escrow Protection:</strong> Buyer payments for JI Trust adverts are held securely by <strong>ji.africa</strong> until delivery and inspection are completed.</p>
              <p><strong>2. Dispatch &amp; 72-Hour Inspection Window:</strong> Sellers must dispatch items promptly and mark orders dispatched. Buyers have 72 hours after dispatch to confirm receipt or open a dispute.</p>
              <p><strong>3. 3% JI Trust Service Fee:</strong> A 3% escrow service fee applies only when an escrow order settles.</p>
              <p><strong>4. Bank Settlement:</strong> Ensure your Bank Name, 10-digit Account Number, and Account Holder Name match your legal name or registered business name.</p>
            </div>
            <div className="p-4 border-t border-gray-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setJiTrustEnrolled(true);
                  setShowProfileTrustTerms(false);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black"
              >
                Agree &amp; Join JI Trust
              </button>
              <button
                type="button"
                onClick={() => setShowProfileTrustTerms(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}