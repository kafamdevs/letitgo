"use client";

import React from "react";
import {
  MAPLE_LEAF_SVG_PATH,
  MAPLE_LEAF_VIEWBOX,
} from "@/ritual/modes/leafFireMode";

interface MapleLeafVisualProps {
  className?: string;
}

/**
 * High-detail dried Japanese Maple Leaf (Momiji) SVG with organic autumn
 * gradients, delicate veins, and subtle dried-leaf texture.
 */
export const MapleLeafVisual: React.FC<MapleLeafVisualProps> = ({
  className = "",
}) => {
  return (
    <svg
      viewBox={`0 0 ${MAPLE_LEAF_VIEWBOX} ${MAPLE_LEAF_VIEWBOX}`}
      className={`h-full w-full select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Warm dried autumn maple gradient */}
        <radialGradient id="mapleBaseGrad" cx="50%" cy="48%" r="54%">
          <stop offset="0%" stopColor="#df7e4b" />
          <stop offset="38%" stopColor="#c95a30" />
          <stop offset="72%" stopColor="#9d371b" />
          <stop offset="100%" stopColor="#6c2110" />
        </radialGradient>

        {/* Subtle sunlit / firelit highlight across upper-center palm */}
        <linearGradient id="mapleHighlightGrad" x1="20%" y1="10%" x2="80%" y2="90%">
          <stop offset="0%" stopColor="#f2a666" stopOpacity="0.28" />
          <stop offset="50%" stopColor="#d96b38" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#3a1208" stopOpacity="0.32" />
        </linearGradient>

        {/* Organic dried paper/leaf grain */}
        <filter id="leafGrain" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.045"
            numOctaves="4"
            seed="7"
            result="noise"
          />
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.08 0"
            in="noise"
            result="softNoise"
          />
          <feComposite in="softNoise" in2="SourceGraphic" operator="atop" />
        </filter>

        {/* Clip for veins and mottling */}
        <clipPath id="mapleLeafClip">
          <path d={MAPLE_LEAF_SVG_PATH} />
        </clipPath>
      </defs>

      {/* Main leaf silhouette */}
      <path
        d={MAPLE_LEAF_SVG_PATH}
        fill="url(#mapleBaseGrad)"
        stroke="#591b0d"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Directional warm/shadow wash */}
      <path
        d={MAPLE_LEAF_SVG_PATH}
        fill="url(#mapleHighlightGrad)"
      />

      {/* Organic mottling & veins clipped strictly inside leaf */}
      <g clipPath="url(#mapleLeafClip)">
        {/* Subtle autumn aging spots */}
        <ellipse cx="195" cy="195" rx="38" ry="26" fill="#702310" opacity="0.14" />
        <ellipse cx="322" cy="275" rx="44" ry="28" fill="#e89a5a" opacity="0.12" />
        <ellipse cx="250" cy="310" rx="52" ry="30" fill="#5e1b0c" opacity="0.12" />

        {/* Subtle organic fiber texture overlay */}
        <rect
          x="0"
          y="0"
          width="500"
          height="500"
          fill="transparent"
          filter="url(#leafGrain)"
        />

        {/* Primary palmate veins radiating from base (250, 365) */}
        <g
          stroke="#5c1f10"
          strokeLinecap="round"
          fill="none"
          opacity="0.48"
        >
          {/* Central vein */}
          <path d="M 250 375 Q 249 240 250 54" strokeWidth="2.4" />
          {/* Upper-right vein */}
          <path d="M 252 342 Q 305 220 370 100" strokeWidth="2.1" />
          {/* Upper-left vein */}
          <path d="M 248 342 Q 195 220 130 100" strokeWidth="2.1" />
          {/* Middle-right vein */}
          <path d="M 254 345 Q 345 275 450 214" strokeWidth="2.0" />
          {/* Middle-left vein */}
          <path d="M 246 345 Q 155 275 50 214" strokeWidth="2.0" />
          {/* Lower-right vein */}
          <path d="M 256 350 Q 332 340 414 352" strokeWidth="1.7" />
          {/* Lower-left vein */}
          <path d="M 244 350 Q 168 340 86 352" strokeWidth="1.7" />

          {/* Delicate secondary veins */}
          <g strokeWidth="1" opacity="0.65">
            <path d="M 250 180 Q 268 158 282 146" />
            <path d="M 250 180 Q 232 158 218 146" />
            <path d="M 250 135 Q 264 115 272 104" />
            <path d="M 250 135 Q 236 115 228 104" />

            <path d="M 318 198 Q 344 188 362 174" />
            <path d="M 336 164 Q 358 146 372 132" />
            <path d="M 182 198 Q 156 188 138 174" />
            <path d="M 164 164 Q 142 146 128 132" />

            <path d="M 358 268 Q 388 262 414 250" />
            <path d="M 390 248 Q 416 236 436 226" />
            <path d="M 142 268 Q 112 262 86 250" />
            <path d="M 110 248 Q 84 236 64 226" />
          </g>
        </g>

        {/* Inner rim highlight for tactile thickness */}
        <path
          d={MAPLE_LEAF_SVG_PATH}
          fill="none"
          stroke="#f3b078"
          strokeWidth="2.5"
          opacity="0.22"
        />
      </g>

      {/* Stem shading */}
      <path
        d="M 250 375 C 249 412, 251 446, 258 476"
        stroke="#431409"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
      />
    </svg>
  );
};
