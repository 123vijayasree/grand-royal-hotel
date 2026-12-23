import React from 'react';

export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  light = false,
}) {
  const isCenter = align === 'center';
  return (
    <div className={isCenter ? 'text-center max-w-2xl mx-auto' : 'max-w-2xl'}>
      {eyebrow && (
        <p className={`eyebrow mb-3 ${light ? 'text-royal-goldLight' : ''}`}>{eyebrow}</p>
      )}
      <h2
        className={`text-2xl sm:text-4xl font-light tracking-wide leading-tight ${
          light ? 'text-white' : 'text-royal-green'
        }`}
      >
        {title}
      </h2>
      <div className={`${isCenter ? 'gold-divider-center' : 'gold-divider'} my-5`} />
      {subtitle && (
        <p
          className={`text-sm leading-7 font-light ${
            light ? 'text-white/75' : 'text-royal-muted'
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
