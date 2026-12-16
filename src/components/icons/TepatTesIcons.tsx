import React from 'react';

interface IconProps {
  size?: number;
  active?: boolean;
  className?: string;
}

/**
 * 1. Ikon Kuesioner / Lembar Asesmen Presisi (Duotone)
 */
export function IconSurvey({ size = 18, active = false, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="4"
        y="3"
        width="16"
        height="18"
        rx="3.2"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M8.5 8.5H15.5M8.5 12.5H15.5M8.5 16.5H12.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 2. Ikon Video Edukasi / Sinema Pembelajaran (Duotone)
 */
export function IconVideoPlay({ size = 18, active = false, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="4.5"
        width="18"
        height="15"
        rx="3.5"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M10.2 9.3L15.1 12L10.2 14.7V9.3Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 3. Ikon Konsultasi / Pendampingan Privat (Tanpa Bintang AI Klise)
 */
export function IconConsult({ size = 18, active = false, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 11.5C20 15.6421 16.4183 19 12 19C10.7137 19 9.4983 18.7145 8.4216 18.2073L4.2 19.4L5.3586 15.7924C4.5023 14.5687 4 13.0914 4 11.5C4 7.35786 7.58172 4 12 4C16.4183 4 20 7.35786 20 11.5Z"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M8.8 11.5H15.2M8.8 8.8H12.6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 4. Ikon Modul Bacaan / Pustaka Kesehatan (Duotone)
 */
export function IconLibrary({ size = 18, active = false, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4.5 5.8C4.5 4.2536 5.7536 3 7.3 3H19.2V19.5H7.3C5.7536 19.5 4.5 18.2464 4.5 16.7V5.8Z"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 16.8C4.5 15.5297 5.52975 14.5 6.8 14.5H19.2V21H6.8C5.52975 21 4.5 19.9703 4.5 18.7V16.8Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 7.5H15"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 5. Ikon Perisai Privasi & Enkripsi (Duotone)
 */
export function IconShieldLock({ size = 16, active = true, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.8L4.5 6.2V11.6C4.5 16.65 7.72 21.18 12 22.4C16.28 21.18 19.5 16.65 19.5 11.6V6.2L12 2.8Z"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M9.2 12.3L11.1 14.2L15 9.9"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 6. Ikon Mode Samaran (Stealth Eye-Off Precision)
 */
export function IconStealth({ size = 15, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M3.5 3.5L20.5 20.5"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
      <path
        d="M10.58 10.58C10.21 10.95 10 11.46 10 12C10 13.1 10.9 14 12 14C12.54 14 13.05 13.79 13.42 13.42"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
      <path
        d="M9.88 4.28C10.57 4.1 11.28 4 12 4C16.8 4 20.87 7.06 22.4 11.5C21.84 13.12 20.89 14.57 19.65 15.74M6.35 6.35C4.3 7.6 2.74 9.41 1.6 11.5C3.13 15.94 7.2 19 12 19C13.86 19 15.62 18.52 17.15 17.68"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 7. Emblem Avatar Pendamping Konsultasi (Menggantikan Ikon Sparkles AI)
 */
export function IconCounselorAvatar({ size = 18, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 3.2L5 6.3V11.5C5 16.1 7.98 20.22 12 21.4C16.02 20.22 19 16.1 19 11.5V6.3L12 3.2Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M12 8.5V14.5M9 11.5H15"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 8. Ikon Pengisian Simulasi / Kalibrasi Instrumen (Menggantikan Petir Ganda)
 */
export function IconSliders({ size = 14, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 7H10M14 7H20M4 17H12M16 17H20"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
      <circle cx="12" cy="7" r="2.2" stroke="currentColor" strokeWidth="1.85" />
      <circle cx="14" cy="17" r="2.2" stroke="currentColor" strokeWidth="1.85" />
    </svg>
  );
}

/**
 * 9. Ikon Bantuan & Dukungan Pasca-Tes (Heart Care Duotone)
 */
export function IconSupportHeart({ size = 18, active = false, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 20.4C12 20.4 4 15.3 4 9.3C4 6.5 6.2 4.3 8.9 4.3C10.5 4.3 11.9 5.1 12 6.2C12.1 5.1 13.5 4.3 15.1 4.3C17.8 4.3 20 6.5 20 9.3C20 15.3 12 20.4 12 20.4Z"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.18 : 0}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M12 9.2V13.6M9.8 11.4H14.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 10. Ikon Check-In Adaptif JITAI (Pulse Activity Card Duotone)
 */
export function IconCheckInPulse({ size = 18, active = false, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3.5"
        y="4"
        width="17"
        height="16"
        rx="3.8"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.18 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M6.8 12.5H9.3L10.9 8.8L13.1 15.2L14.7 12.5H17.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 11. Ikon Kuis Pemahaman Formatif (Check Badge Duotone)
 */
export function IconQuizCheck({ size = 18, active = false, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.18 : 0}
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M8.6 12.3L10.9 14.6L15.6 9.7"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
