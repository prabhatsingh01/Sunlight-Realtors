import React from 'react';

// Shows the whole picture, never cropped. A blurred copy fills the space around it, so there are
// no empty bars. The parent must be `relative overflow-hidden`.
export default function FittedImage({ src, alt, ...props }) {
  return (
    <>
      <img src={src} alt="" aria-hidden="true" decoding="async" className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-60" />
      <img {...props} src={src} alt={alt} decoding="async" className="absolute inset-0 w-full h-full object-contain" />
    </>
  );
}
