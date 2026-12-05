import { useState } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getImageUrl(path) {
  if (!path) return '';
  const origin = new URL(API_BASE_URL, window.location.origin).origin;
  return new URL(path, origin).href;
}

export default function MessageAvatar({ name, picture, size = 'md', online = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  const sizeClass = size === 'sm' ? 'h-9 w-9 text-xs' : size === 'lg' ? 'h-12 w-12 text-base' : 'h-11 w-11 text-sm';
  const imageUrl = getImageUrl(picture);

  return (
    <span className={`relative inline-flex shrink-0 ${sizeClass}`}>
      <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-cyan-500/30 to-blue-600/40 font-semibold text-cyan-100 ring-1 ring-white/10">
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          name?.trim()?.[0]?.toLocaleUpperCase() || '?'
        )}
      </span>
      <span
        className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-900 ${
          online ? 'bg-emerald-400' : 'bg-slate-500'
        }`}
        aria-label={online ? 'Online' : 'Offline'}
        title={online ? 'Online' : 'Offline'}
      />
    </span>
  );
}
