'use client';

import React from 'react';

export const LuminousBackground: React.FC = () => {
  return (
    <div
      className="bg-wrapper"
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: '#FFFFFF',
        zIndex: -1,
        pointerEvents: 'none'
      }}
    >
      {/* Clean, minimalist subtle ambient gradient for depth */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'radial-gradient(circle at 50% 20%, #FFFFFF 0%, #FAFAFA 60%, #F4F4F5 100%)'
        }}
      />
    </div>
  );
};
