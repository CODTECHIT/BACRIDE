import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bank,
  CheckCircle,
  IdentificationCard,
  ShieldCheck,
  SignOut,
  UploadSimple,
  UsersThree,
} from '@phosphor-icons/react';
import { RiderBottomNav } from '../components/BottomNav';
import type { RiderRouteName } from '../navigation/types';
import { apiRequest, type RiderUser } from '../services/api';
import type { RiderProfileData } from '../types/rider';

const PHASE_DOC_TYPES = [
  { id: 'RC', label: 'Rider RC Image' },
  { id: 'DL', label: 'Driving Licence Image' },
  { id: 'AAD', label: 'Aadhaar Image' },
] as const;

function formatIndianPlate(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  if (clean.length <= 2) return clean;
  if (clean.length <= 4) return `${clean.slice(0, 2)} ${clean.slice(2)}`;
  if (clean.length <= 6) return `${clean.slice(0, 2)} ${clean.slice(2, 4)} ${clean.slice(4)}`;
  return `${clean.slice(0, 2)} ${clean.slice(2, 4)} ${clean.slice(4, 6)} ${clean.slice(6)}`;
}

export const KycScreen: React.FC<{
  onNavigate: (route: RiderRouteName) => void;
  user?: RiderUser | null;
  profile?: RiderProfileData | null;
  onProfileUpdated?: (p: RiderProfileData) => void;
  onUserUpdated?: (u: RiderUser) => void;
  onLogout?: () => void;
}> = ({ onNavigate, user, profile, onProfileUpdated, onUserUpdated, onLogout }) => {
  const [phase, setPhase] = useState<1 | 2 | 3 | 4>(() =>
    profile?.onboardingSubmitted ? 4 : 1
  );

  // Phase 1 state
  const [riderName, setRiderName] = useState(user?.name || '');
  const [vehicleType, setVehicleType] = useState(profile?.vehicleType || 'BIKE');
  const [vehicleModel, setVehicleModel] = useState(profile?.vehicleModel || '');
  const [vehicleNumber, setVehicleNumber] = useState(profile?.vehicleNumber || '');
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);

  // Phase 2 state
  const [ifscCode, setIfscCode] = useState(profile?.ifscCode || '');
  const [bankName, setBankName] = useState(profile?.bankName || '');
  const [branchName, setBranchName] = useState(profile?.branchName || '');
  const [ifscLoading, setIfscLoading] = useState(false);
  const [ifscError, setIfscError] = useState('');
  const [bankAccount, setBankAccount] = useState(profile?.bankAccount || '');
  const [accountHolderName, setAccountHolderName] = useState(
    profile?.accountHolderName || user?.name || ''
  );
  const [nomineeName, setNomineeName] = useState(profile?.nomineeName || '');
  const [nomineeRelation, setNomineeRelation] = useState(profile?.nomineeRelation || 'Father');
  const [nomineePhone, setNomineePhone] = useState(profile?.nomineePhone || '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.name && !riderName) setRiderName(user.name);
    if (user?.name && !accountHolderName) setAccountHolderName(user.name);
  }, [user?.name]);

  useEffect(() => {
    if (!profile) return;
    if (profile.vehicleType) setVehicleType(profile.vehicleType);
    if (profile.vehicleModel) setVehicleModel(profile.vehicleModel);
    if (profile.vehicleNumber) setVehicleNumber(profile.vehicleNumber);
    if (profile.ifscCode) setIfscCode(profile.ifscCode);
    if (profile.bankName) setBankName(profile.bankName);
    if (profile.branchName) setBranchName(profile.branchName);
    if (profile.bankAccount) setBankAccount(profile.bankAccount);
    if (profile.accountHolderName) setAccountHolderName(profile.accountHolderName);
    if (profile.nomineeName) setNomineeName(profile.nomineeName);
    if (profile.nomineeRelation) setNomineeRelation(profile.nomineeRelation);
    if (profile.nomineePhone) setNomineePhone(profile.nomineePhone);
  }, [profile?.id]);

  // Auto-fetch Bank Name & Branch Name when 11-char IFSC is entered
  useEffect(() => {
    const code = ifscCode.trim().toUpperCase();
    if (code.length !== 11) {
      setIfscError('');
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)) {
      setIfscError('Invalid IFSC format (e.g. SBIN0001234)');
      setBankName('');
      setBranchName('');
      return;
    }

    let active = true;
    setIfscLoading(true);
    setIfscError('');
    apiRequest<{ ifsc: string; bankName: string; branchName: string }>(
      `/api/v1/rider/ifsc/${code}`
    )
      .then((res) => {
        if (!active) return;
        setBankName(res.bankName || '');
        setBranchName(res.branchName || '');
      })
      .catch((err) => {
        if (!active) return;
        setBankName('');
        setBranchName('');
        setIfscError(err instanceof Error ? err.message : 'IFSC code not found');
      })
      .finally(() => {
        if (active) setIfscLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ifscCode]);

  const handleUploadDoc = async (docType: string, file: File) => {
    setUploadingDoc(docType);
    setError('');
    try {
      const { uploadUrl, key } = await apiRequest<{ uploadUrl: string; key: string }>(
        '/api/v1/rider/kyc/upload-url',
        {
          method: 'POST',
          body: JSON.stringify({
            docType,
            contentType: file.type || 'image/jpeg',
          }),
        }
      );

      await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type || 'image/jpeg' },
        body: file,
      });

      await apiRequest('/api/v1/rider/kyc/submit', {
        method: 'POST',
        body: JSON.stringify({ docType, s3Key: key }),
      });

      const refreshed = await apiRequest<RiderProfileData>('/api/v1/rider/profile');
      onProfileUpdated?.(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document upload failed');
    } finally {
      setUploadingDoc(null);
    }
  };

  const hasDoc = (docType: string) =>
    Boolean(profile?.documents?.some((d) => d.docType === docType));

  const validatePhase1 = () => {
    setError('');
    if (riderName.trim().length < 2) {
      setError('Please enter Rider Name');
      return false;
    }
    if (vehicleModel.trim().length < 2) {
      setError('Please enter Vehicle Name / Model');
      return false;
    }
    const cleanPlate = vehicleNumber.replace(/\s+/g, '');
    if (cleanPlate.length < 6) {
      setError('Please enter a valid Indian vehicle number (e.g. TS 09 AB 1234)');
      return false;
    }
    for (const d of PHASE_DOC_TYPES) {
      if (!hasDoc(d.id)) {
        setError(`Please upload ${d.label}`);
        return false;
      }
    }
    return true;
  };

  const validatePhase2 = () => {
    setError('');
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode.trim().toUpperCase())) {
      setError('Please enter a valid 11-character IFSC code');
      return false;
    }
    if (!bankName || !branchName) {
      setError('Bank Name and Branch Name must be resolved from IFSC');
      return false;
    }
    if (bankAccount.trim().length < 6) {
      setError('Please enter a valid Bank Account Number');
      return false;
    }
    if (accountHolderName.trim().length < 2) {
      setError('Please enter Bank Account Holder Name');
      return false;
    }
    if (nomineeName.trim().length < 2) {
      setError('Please enter Nominee Name');
      return false;
    }
    if (nomineePhone.trim().length < 10) {
      setError('Please enter valid 10-digit Nominee Phone Number');
      return false;
    }
    return true;
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const updatedUser = await apiRequest<RiderUser>('/api/v1/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: riderName.trim() }),
      });
      onUserUpdated?.(updatedUser);

      const updatedProfile = await apiRequest<RiderProfileData>('/api/v1/rider/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          vehicleType,
          vehicleModel: vehicleModel.trim(),
          vehicleNumber: formatIndianPlate(vehicleNumber),
          ifscCode: ifscCode.trim().toUpperCase(),
          bankName: bankName.trim(),
          branchName: branchName.trim(),
          bankAccount: bankAccount.trim(),
          accountHolderName: accountHolderName.trim(),
          nomineeName: nomineeName.trim(),
          nomineeRelation,
          nomineePhone: nomineePhone.trim(),
          onboardingSubmitted: true,
        }),
      });
      onProfileUpdated?.(updatedProfile);
      setPhase(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit onboarding');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#16191F] relative">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('Home')}
              className="p-2 -ml-2 rounded-xl text-white hover:bg-white/10 cursor-pointer"
              aria-label="Back to Home"
            >
              <ArrowLeft size={22} weight="bold" />
            </button>
            <div>
              <h1 className="font-display text-[18px] font-bold text-white tracking-tight">
                Partner Onboarding
              </h1>
              <span className="text-[11px] text-amber-300 font-semibold">
                Phase {phase} of 4 •{' '}
                {phase === 1
                  ? 'Vehicle & KYC Docs'
                  : phase === 2
                  ? 'Bank & Nominee'
                  : phase === 3
                  ? 'Review & Submit'
                  : 'Submitted'}
              </span>
            </div>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="p-2 rounded-xl bg-white/10 text-red-300 hover:bg-white/15 cursor-pointer"
              aria-label="Sign Out"
            >
              <SignOut size={18} weight="bold" />
            </button>
          )}
        </div>

        {/* 4-Phase Stepper Bar */}
        <div className="grid grid-cols-4 gap-1.5 mt-3">
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={`h-1.5 rounded-full transition-all ${
                step <= phase ? 'bg-[#ffae2e]' : 'bg-white/20'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main White Content Sheet */}
      <div className="flex-1 min-h-0 bg-white rounded-t-[28px] px-4 pt-5 pb-6 overflow-y-auto thin-scroll space-y-4">
        {phase === 1 && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-gray-900">
              <IdentificationCard size={20} weight="fill" className="text-[#ffae2e]" />
              <h2 className="font-display text-sm font-extrabold">Phase 1: Rider &amp; Vehicle Details</h2>
            </div>

            <label className="block">
              <span className="text-[11px] font-bold text-gray-500 block mb-1">Rider Name</span>
              <input
                type="text"
                value={riderName}
                onChange={(e) => setRiderName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-900 focus:outline-none focus:border-amber-400"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-bold text-gray-500 block mb-1">Vehicle Type</span>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-bold bg-white"
                >
                  <option value="BIKE">BIKE</option>
                  <option value="SCOOTY">SCOOTY</option>
                  <option value="AUTO">AUTO</option>
                  <option value="CAB_MINI">CAB MINI</option>
                  <option value="CAB_SEDAN">CAB SEDAN</option>
                  <option value="CAB_SUV">CAB SUV</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] font-bold text-gray-500 block mb-1">Vehicle Name / Model</span>
                <input
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="e.g. Honda Activa 6G"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-bold focus:outline-none focus:border-amber-400"
                />
              </label>
            </div>

            {/* Indian License Plate Setup */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-gray-500 block">
                Vehicle Number (Indian License Plate)
              </span>
              <div className="flex items-stretch rounded-xl border-2 border-gray-900 overflow-hidden bg-white shadow-xs h-12">
                <div className="w-10 bg-[#003399] text-white flex flex-col items-center justify-center shrink-0">
                  <span className="text-[8px] font-black leading-none">IND</span>
                  <span className="w-2.5 h-2.5 rounded-full border border-white/70 mt-0.5" />
                </div>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(formatIndianPlate(e.target.value))}
                  placeholder="TS 09 AB 1234"
                  maxLength={13}
                  className="flex-1 px-3 text-base font-black tracking-[0.14em] text-gray-900 uppercase focus:outline-none bg-transparent"
                />
              </div>
            </div>

            {/* Required KYC Documents */}
            <div className="space-y-2 pt-1">
              <span className="text-[11px] font-bold text-gray-500 block">
                Upload Documents (RC, Driving Licence, Aadhaar)
              </span>
              {PHASE_DOC_TYPES.map((doc) => {
                const uploaded = hasDoc(doc.id);
                const isUploading = uploadingDoc === doc.id;
                return (
                  <div
                    key={doc.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                      uploaded ? 'bg-emerald-50/50 border-emerald-200' : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gray-900">{doc.label}</div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                        {uploaded ? (
                          <>
                            <CheckCircle size={13} weight="fill" className="text-emerald-600" />
                            <span className="text-emerald-700 font-semibold">Uploaded</span>
                          </>
                        ) : (
                          <span>Required image</span>
                        )}
                      </div>
                    </div>

                    <label className="px-3 py-1.5 rounded-full bg-[#111318] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                      <UploadSimple size={13} weight="bold" />
                      <span>{isUploading ? 'Uploading...' : uploaded ? 'Change' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        disabled={Boolean(uploadingDoc)}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleUploadDoc(doc.id, file);
                        }}
                      />
                    </label>
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                if (validatePhase1()) setPhase(2);
              }}
              className="w-full py-3.5 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue to Bank &amp; Nominee</span>
              <ArrowRight size={16} weight="bold" />
            </button>
          </div>
        )}

        {phase === 2 && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-gray-900">
              <Bank size={20} weight="fill" className="text-[#ffae2e]" />
              <h2 className="font-display text-sm font-extrabold">Phase 2: Bank &amp; Nominee Details</h2>
            </div>

            <label className="block">
              <span className="text-[11px] font-bold text-gray-500 block mb-1">IFSC Code</span>
              <input
                type="text"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase().slice(0, 11))}
                placeholder="e.g. SBIN0001234"
                maxLength={11}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-black tracking-wider uppercase focus:outline-none focus:border-amber-400"
              />
              {ifscLoading && (
                <span className="text-[10px] text-amber-700 font-semibold mt-1 block">
                  Fetching Bank &amp; Branch name...
                </span>
              )}
              {ifscError && (
                <span className="text-[10px] text-red-600 font-semibold mt-1 block">{ifscError}</span>
              )}
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-bold text-gray-500 block mb-1">Bank Name</span>
                <input
                  type="text"
                  value={bankName}
                  readOnly
                  placeholder="Auto-fetched"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-gray-800"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-bold text-gray-500 block mb-1">Branch Name</span>
                <input
                  type="text"
                  value={branchName}
                  readOnly
                  placeholder="Auto-fetched"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-gray-800"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-bold text-gray-500 block mb-1">Bank Account Number</span>
              <input
                type="text"
                inputMode="numeric"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter Account Number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold focus:outline-none focus:border-amber-400"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-bold text-gray-500 block mb-1">Bank Account Holder Name</span>
              <input
                type="text"
                value={accountHolderName}
                onChange={(e) => setAccountHolderName(e.target.value)}
                placeholder="Name as per bank passbook"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold focus:outline-none focus:border-amber-400"
              />
            </label>

            <div className="border-t border-gray-100 pt-3 space-y-3">
              <div className="flex items-center gap-2 text-gray-900">
                <UsersThree size={18} weight="fill" className="text-[#ffae2e]" />
                <span className="text-xs font-extrabold">Nominee Details</span>
              </div>

              <label className="block">
                <span className="text-[11px] font-bold text-gray-500 block mb-1">Nominee Name</span>
                <input
                  type="text"
                  value={nomineeName}
                  onChange={(e) => setNomineeName(e.target.value)}
                  placeholder="Nominee Full Name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold focus:outline-none focus:border-amber-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-[11px] font-bold text-gray-500 block mb-1">Relation</span>
                  <select
                    value={nomineeRelation}
                    onChange={(e) => setNomineeRelation(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-bold bg-white"
                  >
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Brother">Brother</option>
                    <option value="Sister">Sister</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-bold text-gray-500 block mb-1">Nominee Number</span>
                  <input
                    type="tel"
                    value={nomineePhone}
                    onChange={(e) => setNomineePhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs font-bold focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>
            </div>

            {error && (
              <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setPhase(1);
                }}
                className="flex-1 py-3.5 rounded-full border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (validatePhase2()) setPhase(3);
                }}
                className="flex-[2] py-3.5 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Review &amp; Submit</span>
                <ArrowRight size={15} weight="bold" />
              </button>
            </div>
          </div>
        )}

        {phase === 3 && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-gray-900">
              <ShieldCheck size={20} weight="fill" className="text-[#ffae2e]" />
              <h2 className="font-display text-sm font-extrabold">Phase 3: Review Your Application</h2>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-2 text-xs">
              <div className="font-extrabold text-gray-900 uppercase text-[10px] tracking-wider">
                Rider &amp; Vehicle
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Rider Name</span>
                <span className="font-bold text-gray-900">{riderName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Vehicle</span>
                <span className="font-bold text-gray-900">
                  {vehicleType} • {vehicleModel}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">License Plate</span>
                <span className="font-black px-2 py-0.5 rounded border border-gray-800 bg-white text-[11px]">
                  IND • {formatIndianPlate(vehicleNumber)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Documents</span>
                <span className="font-bold text-emerald-700">RC, DL &amp; Aadhaar Uploaded</span>
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-2 text-xs">
              <div className="font-extrabold text-gray-900 uppercase text-[10px] tracking-wider">
                Bank &amp; Nominee
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">IFSC</span>
                <span className="font-bold text-gray-900">{ifscCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Bank / Branch</span>
                <span className="font-bold text-gray-900 text-right">
                  {bankName} ({branchName})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Account No.</span>
                <span className="font-bold text-gray-900">{bankAccount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Account Holder</span>
                <span className="font-bold text-gray-900">{accountHolderName}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 pt-2">
                <span className="text-gray-500">Nominee</span>
                <span className="font-bold text-gray-900">
                  {nomineeName} ({nomineeRelation}) • {nomineePhone}
                </span>
              </div>
            </div>

            {error && (
              <div className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setPhase(2)}
                className="flex-1 py-3.5 rounded-full border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinalSubmit}
                className="flex-[2] py-3.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle size={16} weight="bold" />
                <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
              </button>
            </div>
          </div>
        )}

        {phase === 4 && (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle size={40} weight="fill" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-black text-gray-900">
                Submitted Successfully!
              </h2>
              <p className="text-xs text-gray-600 leading-relaxed max-w-xs mx-auto">
                Our support team will review your documents and approve your account status within{' '}
                <span className="font-bold text-gray-900">24 hours</span>.
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-left space-y-1">
              <div className="text-xs font-extrabold text-amber-900">
                Current Status: {profile?.kycStatus || 'PENDING'}
              </div>
              <div className="text-[11px] text-amber-800">
                Once our Admin team approves your documents, your dashboard status will turn green and you can start receiving orders.
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('Home')}
              className="w-full py-3.5 rounded-full bg-[#ffae2e] hover:bg-[#e89a1f] text-[#111318] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Go to Dashboard</span>
              <ArrowRight size={16} weight="bold" />
            </button>
          </div>
        )}
      </div>

      <RiderBottomNav active="Profile" onNavigate={onNavigate} />
    </div>
  );
};
