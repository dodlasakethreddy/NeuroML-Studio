import React from 'react';

const getInitials = (nameOrEmail) => {
  if (!nameOrEmail) return 'NM';
  const cleaned = String(nameOrEmail).trim();
  if (!cleaned) return 'NM';
  const parts = cleaned.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
};

export const UserAvatar = ({ user, size = 'md', className = '' }) => {
  const displayName = user?.name || user?.username || user?.email || 'User';
  const initials = getInitials(displayName);

  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-9 h-9 text-xs',
    lg: 'w-14 h-14 text-base',
  };

  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={displayName}
        className={`${sizes[size] || sizes.md} rounded-full object-cover ring-1 ring-purple-500/40 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={displayName}
      className={`${sizes[size] || sizes.md} rounded-full bg-gradient-to-br from-purple-600/30 to-blue-600/30 border border-purple-500/40 text-purple-200 font-semibold flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {initials}
    </div>
  );
};

export default UserAvatar;
