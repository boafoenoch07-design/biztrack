export default function BizTrackLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#151c28" />
      <path
        d="M21 16h13.5c6.9 0 11.5 3.9 11.5 9.6 0 3.7-2 6.5-5.3 7.8 4.2 1.2 6.8 4.4 6.8 8.9 0 6.2-5 10.2-12.4 10.2H21V36h5.5v11.2h8.3c4.2 0 6.8-2.1 6.8-5.3 0-3.2-2.6-5.2-6.8-5.2H26.5v-5.3h7.6c3.8 0 6.1-1.9 6.1-4.8 0-3-2.3-4.9-6.1-4.9h-7.6V31H21V16Z"
        fill="#10b981"
      />
      <rect x="21" y="34" width="5" height="10" rx="2" fill="#34d399" />
      <rect x="28" y="29" width="5" height="15" rx="2" fill="#10b981" />
      <rect x="35" y="24" width="5" height="20" rx="2" fill="#34d399" />
    </svg>
  );
}
