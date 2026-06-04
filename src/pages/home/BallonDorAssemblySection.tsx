import React from 'react';

export function BallonDorAssemblySection() {
  return (
    <section
      id="ballon-assembly"
      className="relative z-10 h-[385vh] min-h-[2900px] overflow-visible bg-[rgb(var(--color-primary))] text-white"
    >
      <div className="sticky top-0 h-screen min-h-[640px] overflow-hidden">
        <img
          src="/images/stadium.jpg"
          alt=""
          loading="lazy"
          draggable={false}
          className="absolute inset-0 h-full w-full select-none object-cover opacity-48"
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(212,175,55,0.18),transparent_28%),linear-gradient(180deg,rgba(0,0,0,0.18),rgba(0,0,0,0.58)_72%,rgba(0,0,0,0.82))]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.72)_100%)]" />
      </div>
    </section>
  );
}

