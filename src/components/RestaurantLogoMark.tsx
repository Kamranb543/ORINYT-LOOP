import { useEffect, useState } from 'react';
import { OrinytOwlLogo } from '@/src/components/OrinytOwlLogo';

interface RestaurantLogoMarkProps {
  logoUrl?: string;
  name: string;
  containerClassName?: string;
  iconClassName?: string;
}

export function RestaurantLogoMark({
  logoUrl,
  name,
  containerClassName = 'w-9 h-9 rounded-lg bg-[#131316] border border-white/10 text-[#E2B55A]',
  iconClassName = 'w-5 h-5',
}: RestaurantLogoMarkProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logoUrl]);

  return (
    <div
      className={`flex items-center justify-center overflow-hidden shrink-0 ${containerClassName}`}
    >
      {logoUrl && !failed ? (
        <img
          src={logoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <OrinytOwlLogo className={iconClassName} />
      )}
    </div>
  );
}
