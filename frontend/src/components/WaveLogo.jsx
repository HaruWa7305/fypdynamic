import React from 'react';

export default function WaveLogo({ className = "w-8 h-8" }) {
  return (
    <svg 
      className={className} 
      viewBox="0 0 40 40" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="waveGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <linearGradient id="waveGrad2" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#818CF8" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill="#1E243B" stroke="#3B4468" strokeWidth="1.5" />
      <path 
        d="M8 24C12 14 16 12 20 20C24 28 28 26 32 18" 
        stroke="url(#waveGrad1)" 
        strokeWidth="3.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
      <path 
        d="M8 18C12 10 16 8 20 16C24 24 28 22 32 14" 
        stroke="url(#waveGrad2)" 
        strokeWidth="2.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        opacity="0.85"
      />
      <circle cx="20" cy="20" r="2.5" fill="#38BDF8" />
    </svg>
  );
}
