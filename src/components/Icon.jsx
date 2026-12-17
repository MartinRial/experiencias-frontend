import React from "react";

const iconShapes = {
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  camera: (
    <>
      <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.8 8.2-2.7 5.7-5.7 2.7 2.7-5.7 5.7-2.7Z" />
    </>
  ),
  uruguayCompass: (
    <>
      <path d="m8 2.5 2.5.1 3 2.2 1.9 1.7-.1 1.9 1.8.6 1.5-1.3 1 1.5.5 1.4 1.4.6.6 1.2.9.8-.7 1.1-1.1 1-.1 1.7-.9.9-.9 1.2-1.8.8-1.4.9-1.9.2-1.5-.5-1.1.4-.8.5-.8-.3-1.6-.7-1.4-.1-.5-.8-1.6-.2-.7-.9-1-.2-.1-3.2.9-.9v-1.2l-.5-1 .3-1.1-.4-1.3.8-1.2-.1-1.1.7-.7-.2-.9.9-.9-.3-.8 1.7.1Z" />
      <g opacity=".46" strokeWidth="1.25">
        <circle cx="12" cy="12" r="3.5" />
        <path d="m13.5 10.5-1 2-2 1 1-2 2-1Z" />
      </g>
    </>
  ),
  location: (
    <>
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  logout: (
    <>
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
    </>
  ),
  tag: (
    <>
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V4h9l8.6 8.6a.6.6 0 0 1 0 .8Z" />
      <circle cx="7.5" cy="8.5" r="1" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="10" cy="7" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
};

const Icon = ({ name, size = 20, className = "" }) => (
  <svg
    aria-hidden="true"
    className={className}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    focusable="false"
  >
    {iconShapes[name]}
  </svg>
);

export default Icon;
