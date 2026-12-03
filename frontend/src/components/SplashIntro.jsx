import { useEffect, useState } from 'react';

export default function SplashIntro({ storeName = 'Temple Threads', tagline, onFinish }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setExiting(true), 2100);
    const doneTimer = setTimeout(() => onFinish(), 2750);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    setExiting(true);
    setTimeout(onFinish, 450);
  };

  return (
    <div
      className={`splash-overlay ${exiting ? 'exiting' : ''}`}
      role="region"
      aria-label="Welcome to Temple Threads"
    >
      <div className="splash-emblem">
        <div className="splash-ring" aria-hidden="true" />
        <div className="splash-ring-inner" aria-hidden="true" />
        <img
          src="/logo.png"
          alt="Temple Threads Logo"
          className="splash-logo"
        />
      </div>
      <h1 className="splash-title">{storeName}</h1>
      <p className="splash-subtitle">
        {tagline || 'Handcrafted Hair Florals & Heritage Sarees'}
      </p>
      <button type="button" className="splash-skip" onClick={handleSkip}>
        Enter Boutique
      </button>
    </div>
  );
}
