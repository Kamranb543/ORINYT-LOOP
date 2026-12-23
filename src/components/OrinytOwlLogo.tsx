interface OrinytOwlLogoProps {
  className?: string;
}

export function OrinytOwlLogo({ className = 'w-6 h-6' }: OrinytOwlLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8.5 8.5L13.2 11.4C14.7 10.6 16.3 10.2 18 10.2C19.7 10.2 21.3 10.6 22.8 11.4L27.5 8.5L26.2 14.5C27.5 16.5 28.2 18.8 28.2 21.2C28.2 26.8 23.6 31.2 18 31.2C12.4 31.2 7.8 26.8 7.8 21.2C7.8 18.8 8.5 16.5 9.8 14.5L8.5 8.5Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="13.8" cy="18.2" r="2.7" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="22.2" cy="18.2" r="2.7" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="13.8" cy="18.2" r="1" fill="currentColor" />
      <circle cx="22.2" cy="18.2" r="1" fill="currentColor" />
      <path
        d="M16.2 21.6L18 24.4L19.8 21.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.2 26.4C14.6 27.6 16.2 28.2 18 28.2C19.8 28.2 21.4 27.6 22.8 26.4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}
