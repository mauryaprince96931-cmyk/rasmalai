import React from 'react';

export const BirthdayCakeIllustration: React.FC<{ className?: string }> = React.memo(({ className = "w-28 h-28" }) => (
  <svg viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <circle cx="70" cy="76" r="54" fill="var(--bg-soft)" fillOpacity="0.65" />
    <rect x="34" y="82" width="72" height="30" rx="10" fill="var(--primary)" />
    <rect x="44" y="56" width="52" height="24" rx="8" fill="var(--secondary)" />
    <rect x="67.5" y="31" width="5" height="22" rx="2.5" fill="var(--white)" stroke="var(--primary)" strokeWidth="1" />
  </svg>
));

export const BirthdayGiftIllustration: React.FC<{ className?: string }> = React.memo(({ className = "w-24 h-24" }) => (
  <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <rect x="28" y="54" width="64" height="44" rx="10" fill="var(--white)" stroke="var(--secondary)" strokeWidth="2" />
    <rect x="54" y="54" width="12" height="44" fill="var(--primary)" />
  </svg>
));

export const BirthdayBalloonPair: React.FC<{ className?: string }> = React.memo(({ className = "w-20 h-24" }) => (
  <svg viewBox="0 0 100 120" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <ellipse cx="35" cy="42" rx="20" ry="24" fill="var(--bg-soft)" stroke="var(--primary)" strokeWidth="1.5" />
    <ellipse cx="66" cy="34" rx="21" ry="25" fill="var(--primary)" />
  </svg>
));

export const BirthdayBuntingGarland: React.FC<{ className?: string }> = React.memo(({ className = "w-full h-10" }) => (
  <svg viewBox="0 0 360 44" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="none" aria-hidden="true">
    <path d="M8 6 Q180 26 352 6" stroke="var(--primary)" strokeOpacity="0.35" strokeWidth="1.5" fill="none" />
  </svg>
));

export const BirthdayConfettiOverlay: React.FC<{ active?: boolean }> = React.memo(({ active = true }) => {
  if (!active) return null;
  return <div className="fixed inset-0 pointer-events-none overflow-hidden z-20" aria-hidden="true" />;
});
