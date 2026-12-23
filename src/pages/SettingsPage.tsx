import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Plus,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import { RestaurantLogoMark } from '@/src/components/RestaurantLogoMark';
import type {
  Restaurant,
  RestaurantSettingsPatch,
  StreakStep,
} from '@/src/types/orinyt';
import { formatPkr } from '@/src/utils/format';

interface SettingsPageProps {
  restaurant: Restaurant;
  onBack: () => void;
  onSave: (patch: RestaurantSettingsPatch) => Promise<void>;
}

const MAX_STEPS = 10;

export function SettingsPage({
  restaurant,
  onBack,
  onSave,
}: SettingsPageProps) {
  const [name, setName] = useState(restaurant.name);
  const [logoUrl, setLogoUrl] = useState(restaurant.logoUrl);
  const [codeExpiryDays, setCodeExpiryDays] = useState(restaurant.codeExpiryDays);
  const [inactiveDays, setInactiveDays] = useState(restaurant.inactiveDays);
  const [steps, setSteps] = useState<StreakStep[]>(() =>
    restaurant.streakSteps.map((s) => ({ ...s })),
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(restaurant.name);
    setLogoUrl(restaurant.logoUrl);
    setCodeExpiryDays(restaurant.codeExpiryDays);
    setInactiveDays(restaurant.inactiveDays);
    setSteps(restaurant.streakSteps.map((s) => ({ ...s })));
  }, [restaurant]);

  const handleLogoFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file (PNG, JPG, WebP, or SVG).');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError('Image is too large. Please upload a logo under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setUploadError('Failed to read the selected image file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleStepChange = (
    index: number,
    field: 'title' | 'reward',
    value: string,
  ) => {
    setSteps((prev) =>
      prev.map((step, i) => (i === index ? { ...step, [field]: value } : step)),
    );
  };

  const handleAddStep = () => {
    if (steps.length >= MAX_STEPS) return;
    const nextNum = steps.length + 1;
    setSteps((prev) => [
      ...prev,
      {
        step: nextNum,
        title: `Visit ${nextNum}`,
        reward: 'Bonus Reward',
      },
    ]);
  };

  const handleRemoveStep = (index: number) => {
    if (steps.length <= 1) return;
    setSteps((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((s, idx) => ({ ...s, step: idx + 1 })),
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const cleanedSteps: StreakStep[] = steps.map((s, idx) => ({
        step: idx + 1,
        title: s.title.trim() || `Visit ${idx + 1}`,
        reward: s.reward.trim() || 'Reward',
      }));
      await onSave({
        name: name.trim() || restaurant.name,
        logoUrl: logoUrl.trim(),
        codeExpiryDays: Math.max(1, Math.min(90, Number(codeExpiryDays) || 14)),
        inactiveDays: Math.max(3, Math.min(90, Number(inactiveDays) || 10)),
        streakSteps: cleanedSteps,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2200);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-4xl mx-auto"
    >
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8B4AA] hover:text-[#F2C96B] transition-colors mb-2.5 cursor-pointer py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <h1 className="font-display font-bold text-2xl text-white">
            Restaurant Settings
          </h1>
          <p className="text-sm text-[#A19E95] mt-1">
            Update your restaurant brand, expiry rules, and streak step ladder.
          </p>
        </div>

        <div className="rounded-xl bg-[#131316] border border-[#E2B55A]/30 px-4 py-3 shrink-0">
          <div className="flex items-center gap-1.5 text-[#F2C96B] text-[11px] font-medium">
            <Wallet className="w-3.5 h-3.5" />
            <span>Win-Back Wallet</span>
          </div>
          <p className="font-mono font-semibold text-lg text-white mt-0.5 tabular-nums">
            {formatPkr(restaurant.walletBalancePkr)}
          </p>
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-7 space-y-6">
        {/* Restaurant Branding */}
        <section className="rounded-2xl bg-[#131316] border border-white/10 p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display font-semibold text-base text-white">
              Brand Identity
            </h2>
            <p className="text-xs text-[#A19E95] mt-0.5">
              Changes appear immediately on your streak card, customer page, and QR tent.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Logo upload & preview */}
            <div className="md:col-span-5 flex items-center gap-4">
              <RestaurantLogoMark
                logoUrl={logoUrl}
                name={name || restaurant.name}
                containerClassName="w-16 h-16 rounded-2xl bg-[#0B0B0D] border border-white/15 text-[#F2C96B]"
                iconClassName="w-8 h-8"
              />
              <div className="space-y-2 min-w-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#1C1C21] border border-white/15 hover:border-[#E2B55A]/50 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Logo</span>
                  </button>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl('')}
                      className="min-h-[38px] px-3 rounded-lg text-xs text-[#B8B4AA] hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#8C8980]">PNG, JPG, WebP · max 1.5 MB</p>
                {uploadError && (
                  <p className="text-[11px] text-red-400">{uploadError}</p>
                )}
              </div>
            </div>

            {/* Name & Logo URL */}
            <div className="md:col-span-7 space-y-4">
              <div>
                <label
                  htmlFor="settings-rest-name"
                  className="block text-xs font-medium text-[#E5E2DA] mb-1.5"
                >
                  Restaurant Name
                </label>
                <input
                  id="settings-rest-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter restaurant name"
                  className="w-full h-11 px-3.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E2B55A]"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-logo-url"
                  className="block text-xs font-medium text-[#E5E2DA] mb-1.5"
                >
                  Logo Image URL (optional)
                </label>
                <input
                  id="settings-logo-url"
                  type="url"
                  value={logoUrl.startsWith('data:') ? '' : logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder={
                    logoUrl.startsWith('data:')
                      ? 'Custom uploaded logo active'
                      : 'https://example.com/logo.png'
                  }
                  className="w-full h-10 px-3.5 rounded-lg bg-[#0B0B0D] border border-white/12 text-xs text-white placeholder:text-[#78756E] focus:outline-none focus:border-[#E2B55A]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Expiry & Inactivity Rules */}
        <section className="rounded-2xl bg-[#131316] border border-white/10 p-5 sm:p-6 space-y-4">
          <h2 className="font-display font-semibold text-base text-white">
            Expiry &amp; Inactivity Rules
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-expiry-days"
                className="block text-xs font-medium text-[#E5E2DA] mb-1.5"
              >
                Code Expiry / Reset (days)
              </label>
              <input
                id="settings-expiry-days"
                type="number"
                min={1}
                max={90}
                value={codeExpiryDays}
                onChange={(e) => setCodeExpiryDays(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#E2B55A]"
              />
              <p className="text-[11px] text-[#8C8980] mt-1">
                Shown on customer cards as Expires / Reset date.
              </p>
            </div>

            <div>
              <label
                htmlFor="settings-inactive-days"
                className="block text-xs font-medium text-[#E5E2DA] mb-1.5"
              >
                Inactive Threshold (days)
              </label>
              <input
                id="settings-inactive-days"
                type="number"
                min={3}
                max={90}
                value={inactiveDays}
                onChange={(e) => setInactiveDays(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#E2B55A]"
              />
              <p className="text-[11px] text-[#8C8980] mt-1">
                Flags guests who haven’t visited recently.
              </p>
            </div>
          </div>
        </section>

        {/* Dynamic Streak Steps Builder */}
        <section className="rounded-2xl bg-[#131316] border border-white/10 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-base text-white">
                Streak Steps ({steps.length})
              </h2>
              <p className="text-xs text-[#A19E95] mt-0.5">
                Default is 5 steps. Add or remove steps to match your reward program.
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddStep}
              disabled={steps.length >= MAX_STEPS}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#1C1C21] border border-[#E2B55A]/45 hover:bg-[#27272E] text-xs font-semibold text-[#F2C96B] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Step</span>
            </button>
          </div>

          <div className="space-y-3">
            {steps.map((step, index) => (
              <div
                key={`step-${index}`}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-center p-3 rounded-xl bg-[#0B0B0D] border border-white/8"
              >
                <div className="sm:col-span-2 flex items-center justify-between sm:justify-start">
                  <span className="font-mono text-xs font-semibold text-[#F2C96B] tabular-nums">
                    Step {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveStep(index)}
                    disabled={steps.length <= 1}
                    aria-label={`Remove step ${index + 1}`}
                    className="sm:hidden p-1.5 rounded-md text-[#8C8980] hover:text-red-400 disabled:opacity-25 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="sm:col-span-4">
                  <input
                    type="text"
                    aria-label={`Step ${index + 1} title`}
                    value={step.title}
                    onChange={(e) => handleStepChange(index, 'title', e.target.value)}
                    placeholder="Step title (e.g. First Visit)"
                    className="w-full h-10 px-3 rounded-lg bg-[#131316] border border-white/12 text-sm text-white placeholder:text-[#78756E] focus:outline-none focus:border-[#E2B55A]"
                  />
                </div>

                <div className="sm:col-span-5">
                  <input
                    type="text"
                    aria-label={`Step ${index + 1} reward`}
                    value={step.reward}
                    onChange={(e) => handleStepChange(index, 'reward', e.target.value)}
                    placeholder="Reward (e.g. Free Mint Margarita)"
                    className="w-full h-10 px-3 rounded-lg bg-[#131316] border border-white/12 text-sm text-white placeholder:text-[#78756E] focus:outline-none focus:border-[#E2B55A]"
                  />
                </div>

                <div className="hidden sm:flex sm:col-span-1 justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveStep(index)}
                    disabled={steps.length <= 1}
                    aria-label={`Remove step ${index + 1}`}
                    className="p-2 rounded-lg text-[#8C8980] hover:text-red-400 hover:bg-white/5 disabled:opacity-25 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2 pb-6">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-5 rounded-lg border border-white/15 bg-transparent hover:bg-white/5 text-sm font-medium text-[#E5E2DA] transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-7 rounded-lg bg-[#D4A044] hover:bg-[#E2B55A] text-[#0B0B0D] font-bold text-sm transition-colors cursor-pointer active:scale-[0.98] disabled:opacity-60"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Changes Saved</span>
              </>
            ) : (
              <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
