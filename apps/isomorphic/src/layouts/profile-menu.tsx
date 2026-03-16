'use client'; 

import { Title, Text, Button, Popover } from 'rizzui';
import CogSolidIcon from '@core/components/icons/cog-solid';
import cn from '@core/utils/class-names';
import { routes } from '@/config/routes';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export default function ProfileMenu({
  buttonClassName,
  avatarClassName,
  username = false,
}: {
  buttonClassName?: string;
  avatarClassName?: string;
  username?: boolean;
}) {
  const { user, logout } = useAuth();
  return (
    <ProfileMenuPopover>
      <Popover.Trigger>
        <button
          className={cn(
            'w-9 shrink-0 rounded-full outline-none focus-visible:ring-[1.5px] focus-visible:ring-gray-400 focus-visible:ring-offset-2 active:translate-y-px sm:w-10',
            buttonClassName
          )}
        >
          <span
            className={cn(
              'relative h-[34px] w-[34px] shadow backdrop-blur-md bg-white dark:bg-gray-100 md:h-9 md:w-9 rounded-full inline-flex items-center justify-center',
              avatarClassName
            )}
          >
            <CogSolidIcon strokeWidth={1.8} className="h-5 w-5 animate-spin-slow" />
          </span>
          {!!username && user && (
            <span className="username hidden text-gray-200 dark:text-gray-700 md:inline-flex">
              Hi, {user.names}
            </span>
          )}
        </button>
      </Popover.Trigger>

      <Popover.Content className="z-[9999] p-0 dark:bg-gray-100 [&>svg]:dark:fill-gray-100">
        <DropdownMenu user={user ?? undefined} />
      </Popover.Content>
    </ProfileMenuPopover>
  );
}

function ProfileMenuPopover({ children }: React.PropsWithChildren<{}>) {
  const { logout } = useAuth();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  return (
    <Popover
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      shadow="sm"
      placement="bottom-end"
    >
      {children}
    </Popover>
  );
}

function DropdownMenu({ user }: { user?: { username: string; names: string; last_names: string; role_name: string } }) {
  const { logout } = useAuth();  
  return (
    <div className="w-64 text-left rtl:text-right">
        <div className="flex items-center border-b border-gray-300 px-6 pb-5 pt-6">
        <span className="relative h-10 w-10 shadow backdrop-blur-md bg-white dark:bg-gray-100 rounded-full flex items-center justify-center">
          <CogSolidIcon strokeWidth={1.8} className="h-5 w-5 text-gray-700 animate-spin-slow" />
        </span>
        <div className="ms-3">
          <Title as="h6" className="font-semibold">
            {user ? `${user.names} ${user.last_names}` : 'User'}
          </Title>
          <Text className="text-gray-600">{user ? user.role_name : 'Role'}</Text>
          <Text className="text-gray-600">{user ? user.username : 'username'}</Text>
        </div>
      </div>

      <div className="border-t border-gray-300 px-6 pb-6 pt-5">
        <Button
          onClick={logout}
          className="h-auto w-full justify-start p-0 font-medium text-gray-700 outline-none focus-within:text-gray-600 hover:text-gray-900 focus-visible:ring-0"
          variant="text"
        >
          Cerrar sesión
        </Button>
      </div>
    </div>
  );
}