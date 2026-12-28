"use client";

import { useSiteBranding } from './SiteBrandingProvider';
import {
  SiteBranding,
  clampLogoHeight,
  withAssetVersion,
} from '../lib/branding';

export interface BrandLogoProps {
  placement?: 'navbar' | 'footer' | 'login';
  surface?: 'auto' | 'light' | 'dark';
  className?: string;
  imgClassName?: string;
  overrideBranding?: Partial<SiteBranding>;
  priority?: boolean;
}

export default function BrandLogo({
  placement = 'navbar',
  surface = 'auto',
  className = '',
  imgClassName = '',
  overrideBranding,
  priority = false,
}: BrandLogoProps) {
  const { branding: ctxBranding } = useSiteBranding();
  const branding: SiteBranding = {
    ...ctxBranding,
    ...(overrideBranding || {}),
  };

  const baseHeight = clampLogoHeight(branding.logoMaxHeight);
  const maxHeightPx =
    placement === 'login'
      ? Math.min(52, Math.round(baseHeight * 1.18))
      : placement === 'footer'
      ? Math.min(38, Math.round(baseHeight * 0.9))
      : Math.max(22, Math.round(baseHeight * 0.88));

  const lightSrc = withAssetVersion(branding.logoLightUrl, branding.version);
  const darkSrc = withAssetVersion(branding.logoDarkUrl, branding.version);
  const alt = branding.siteName || 'ji.africa';

  const imgBase = `object-contain w-auto max-w-[175px] select-none ${imgClassName}`;
  const heightStyle = { height: `${maxHeightPx}px`, maxHeight: `${maxHeightPx}px` };

  const renderWordmark = (mode: 'auto' | 'light' | 'dark') => {
    const isDefaultBrand = alt.trim().toLowerCase() === 'ji.africa';
    const textSize =
      placement === 'login'
        ? 'text-2xl'
        : placement === 'footer'
        ? 'text-lg'
        : 'text-lg sm:text-[20px]';
    const secondaryColor =
      mode === 'dark'
        ? 'text-white'
        : mode === 'light'
        ? 'text-gray-900'
        : 'text-gray-900 dark:text-white';

    return (
      <span
        className={`inline-flex items-baseline font-black tracking-tight leading-none whitespace-nowrap ${textSize} ${className}`}
      >
        {isDefaultBrand ? (
          <>
            <span className="text-brand-orange">ji</span>
            <span className={secondaryColor}>.africa</span>
          </>
        ) : (
          <span className={secondaryColor}>{alt}</span>
        )}
      </span>
    );
  };

  // Explicit dark surface (e.g., Footer) -> always prefer Dark Mode logo
  if (surface === 'dark') {
    const src = darkSrc || lightSrc;
    if (!src) return renderWordmark('dark');
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`}>
        <img
          src={src}
          alt={alt}
          style={heightStyle}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          className={`block ${imgBase}`}
        />
      </span>
    );
  }

  // Explicit light surface -> always prefer Light Mode logo
  if (surface === 'light') {
    const src = lightSrc || darkSrc;
    if (!src) return renderWordmark('light');
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`}>
        <img
          src={src}
          alt={alt}
          style={heightStyle}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          className={`block ${imgBase}`}
        />
      </span>
    );
  }

  // Auto surface (Navbar, Login) -> switch via CSS; lazy-load secondary dark logo so light-mode LCP isn't doubled
  if (lightSrc && darkSrc) {
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`}>
        <img
          src={lightSrc}
          alt={alt}
          style={heightStyle}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          className={`block dark:hidden ${imgBase}`}
        />
        <img
          src={darkSrc}
          alt={alt}
          style={heightStyle}
          decoding="async"
          loading="lazy"
          className={`hidden dark:block ${imgBase}`}
        />
      </span>
    );
  }

  if (lightSrc) {
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`}>
        <img
          src={lightSrc}
          alt={alt}
          style={heightStyle}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          className={`block ${imgBase}`}
        />
      </span>
    );
  }

  if (darkSrc) {
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`}>
        <img
          src={darkSrc}
          alt={alt}
          style={heightStyle}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          className={`block ${imgBase}`}
        />
      </span>
    );
  }

  return renderWordmark('auto');
}