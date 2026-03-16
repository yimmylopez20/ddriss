'use client';

import { Badge, ActionIcon } from 'rizzui';
import MessagesDropdown from '@/layouts/messages-dropdown';
import ProfileMenu from '@/layouts/profile-menu';
import SettingsButton from '@/layouts/settings-button';
import RingBellSolidIcon from '@core/components/icons/ring-bell-solid';
import ChatSolidIcon from '@core/components/icons/chat-solid';
import NotificationDropdown from './notification-dropdown';

export default function HeaderMenuRight() {
  return (
    <div className="ms-auto flex shrink-0 items-center gap-3 text-gray-700 xs:gap-3 xl:gap-4 justify-end">
      <SettingsButton />
      <ProfileMenu />
    </div>
  );
}
