'use client';

import Link from 'next/link';
import { Fragment } from 'react';
import { usePathname } from 'next/navigation';
import { Title } from 'rizzui/typography';
import { Collapse } from 'rizzui/collapse';
import cn from '@core/utils/class-names';
import { PiCaretDownBold } from 'react-icons/pi';
import { routes } from '@/config/routes';
import { menuItems } from '@/layouts/hydrogen/menu-items';
import StatusBadge from '@core/components/get-status-badge';
import { useAuth } from '@/contexts/AuthContext';

export function SidebarMenu() {
  const pathname = usePathname();

  const { user, loading } = useAuth();

  if (loading || !user) {
    return (
      <div className="mt-4 pb-3 3xl:mt-6">
        <div className="mx-3 px-3 py-2 text-gray-500">Cargando menú...</div>
      </div>
    );
  }

  const filteredMenu = (menuItems || []).map((item) => {
    if (item.dropdownItems) {
      const filteredDropdown = item.dropdownItems.filter((subItem) => {
        try {
          const roleName = (user as any)?.role_name;
          const roleId = (user as any)?.role_id;
          const isRestricted = roleName === 'Auxiliar de bodega';
          const isEncargado = roleName === 'Encargado de bodega';
          if (isRestricted) {
            if (subItem?.href === (routes.user?.dashboard) || subItem?.name === 'Usuarios') return false;
            if (subItem?.href === (routes.roles?.dashboard) || subItem?.name === 'Roles') return false;
            if (subItem?.href === (routes.logs?.dashboard) || subItem?.name === 'Bitacora') return false;
            if (subItem?.name === 'Promedio de demanda') return false;
            if (subItem?.name === 'Mis promedios de demanda') return false;
          }

          if (isEncargado) {
            if (subItem?.name === 'Promedio de demanda') return false;
          }

          // Hide Bitacora for Encargado de bodega as well
          if (isEncargado) {
            if (subItem?.href === (routes.logs?.dashboard) || subItem?.name === 'Bitacora') return false;
          }
          
          // Permitir que Encargado de logistica vea 'Solicitudes' igual que Encargado de bodega central
          const allowedRoles = ['Administrador', 'Encargado de bodega central', 'encargado de lógistica', 'Encargado de logistica'];
          if (subItem?.name === 'Solicitudes' && !allowedRoles.includes(roleName)) {
            return false;
          }
          
          // Hide "Solicitudes (Distritales)" for all roles except "Encargado de bodega"
          if (subItem?.name === 'Solicitudes (Distritales)' && roleName !== 'Encargado de bodega') {
            return false;
          }
          
          // Ocultar 'Crear solicitud' y 'Enviar solicitud' para Encargado de logistica
          const isLogistica = String(roleName || '').toLowerCase().includes('logistica');
          if (isLogistica && (subItem?.name === 'Crear solicitud' || subItem?.name === 'Enviar solicitud')) {
            return false;
          }
          // Además, ocultar 'Enviar solicitud' para ciertos roles administrativos
          const hideEnviarFor = ['administrador', 'encargado de bodega central'];
          if (subItem?.name === 'Enviar solicitud' && hideEnviarFor.includes(String(roleName || '').toLowerCase())) {
            return false;
          }
          // Hide "Mis promedios de demanda" for admin/logistics roles
          // support a few common spelling/case variants of the role string
          const adminRolesForDemand = [
            'administrador',
            'encargado de bodega central',
            'encargado de logistica',
            'encargado de lógistica',
          ];
          const roleLower = String(roleName || '').toLowerCase();
          if (subItem?.name === 'Mis promedios de demanda' && adminRolesForDemand.includes(roleLower)) {
            return false;
          }
        } catch (e) {
        }
        return true;
      });
      return { ...item, dropdownItems: filteredDropdown };
    }
    return item;
  }).filter((item) => {
    try {
      const roleName = (user as any)?.role_name;
      const roleId = (user as any)?.role_id;
      const isRestricted = roleName === 'Auxiliar de bodega';
      const isEncargado = roleName === 'Encargado de bodega';
      if (isRestricted) {
        if (item?.name === 'Usuarios') return false;
        if (item?.href === (routes.logs?.dashboard) || item?.name === 'Bitacora') return false;
        if (item?.name === 'Solicitudes') return false;
        if (item?.name === 'Sedes') return false;
      }

      // hide Bitacora top-level for Encargado de bodega, keep other permissions intact
      if (isEncargado) {
        if (item?.href === (routes.logs?.dashboard) || item?.name === 'Bitacora') return false;
      }
    } catch (e) {
    }
    return true;
  });

  return (
    <div className="mt-4 pb-3 3xl:mt-6">
      {filteredMenu.map((item, index) => {
        const isActive = pathname === (item?.href as string);
        const pathnameExistInDropdowns = Array.isArray(item?.dropdownItems)
          ? item.dropdownItems.filter((dropdownItem) => dropdownItem.href === pathname)
          : [];
        const isDropdownOpen = pathnameExistInDropdowns.length > 0;

        return (
          <Fragment key={item.name + '-' + index}>
            {item?.dropdownItems ? (
                  <Collapse
                    defaultOpen={isDropdownOpen}
                    header={({ open, toggle }) => (
                      <div
                        onClick={toggle}
                        className={cn(
                          'group relative mx-3 flex cursor-pointer items-center justify-between rounded-md px-3 py-2 font-medium lg:my-1 2xl:mx-5 2xl:my-2',
                          isDropdownOpen
                            ? 'before:top-2/5 text-primary before:absolute before:-start-3 before:block before:h-4/5 before:w-1 before:rounded-ee-md before:rounded-se-md before:bg-primary 2xl:before:-start-5'
                            : 'text-gray-700 transition-colors duration-200 hover:bg-gray-100 dark:text-gray-700/90 dark:hover:text-gray-700'
                        )}
                      >
                        <span className="flex items-center">
                          {item?.icon && (
                            <span
                              className={cn(
                                'me-2 inline-flex h-5 w-5 items-center justify-center rounded-md [&>svg]:h-[20px] [&>svg]:w-[20px]',
                                isDropdownOpen
                                  ? 'text-primary'
                                  : 'text-gray-800 dark:text-gray-500 dark:group-hover:text-gray-700'
                              )}
                            >
                              {item?.icon}
                            </span>
                          )}
                          {item.name}
                        </span>

                        <PiCaretDownBold
                          strokeWidth={3}
                          className={cn(
                            'h-3.5 w-3.5 -rotate-90 text-gray-500 transition-transform duration-200 rtl:rotate-90',
                            open && 'rotate-0 rtl:rotate-0'
                          )}
                        />
                      </div>
                    )}
                  >
                    {item?.dropdownItems?.map((dropdownItem, index) => {
                      const isChildActive =
                        pathname === (dropdownItem?.href as string);

                      return (
                        <Link
                          href={dropdownItem?.href}
                          key={dropdownItem?.name + index}
                          className={cn(
                            'mx-3.5 mb-0.5 flex items-center justify-between rounded-md px-3.5 py-2 font-medium capitalize last-of-type:mb-1 lg:last-of-type:mb-2 2xl:mx-5',
                            isChildActive
                              ? 'text-primary'
                              : 'text-gray-500 transition-colors duration-200 hover:bg-gray-100 hover:text-gray-900'
                          )}
                        >
                          <div className="flex items-center truncate">
                            <span
                              className={cn(
                                'me-[18px] ms-1 inline-flex h-1 w-1 rounded-full bg-current transition-all duration-200',
                                isChildActive
                                  ? 'bg-primary ring-[1px] ring-primary'
                                  : 'opacity-40'
                              )}
                            />{' '}
                            <span className="truncate">
                              {dropdownItem?.name}
                            </span>
                          </div>
                          {dropdownItem?.badge ? (
                            <StatusBadge status={dropdownItem.badge} />
                          ) : null}
                        </Link>
                      );
                    })}
                  </Collapse>
                ) : item?.href ? (
                  <Link
                    href={item?.href}
                    className={cn(
                      'group relative mx-3 my-0.5 flex items-center justify-between rounded-md px-3 py-2 font-medium capitalize lg:my-1 2xl:mx-5 2xl:my-2',
                      isActive
                        ? 'before:top-2/5 text-primary before:absolute before:-start-3 before:block before:h-4/5 before:w-1 before:rounded-ee-md before:rounded-se-md before:bg-primary 2xl:before:-start-5'
                        : 'text-gray-700 transition-colors duration-200 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-700/90'
                    )}
                  >
                    <div className="flex items-center truncate">
                      {item?.icon && (
                        <span
                          className={cn(
                            'me-2 inline-flex size-5 items-center justify-center rounded-md [&>svg]:size-5',
                            isActive
                              ? 'text-primary'
                              : 'text-gray-800 dark:text-gray-500 dark:group-hover:text-gray-700'
                          )}
                        >
                          {item?.icon}
                        </span>
                      )}
                      <span className="truncate">{item.name}</span>
                    </div>
                    {(item as any)?.badge ? (
                      <StatusBadge status={(item as any).badge} />
                    ) : null}
                  </Link>
                ) : (
                  <Title
                    as="h6"
                    className={cn(
                      'mb-2 truncate px-6 text-xs font-normal uppercase tracking-widest text-gray-500 2xl:px-8',
                      index !== 0 && 'mt-6 3xl:mt-7'
                    )}
                  >
                    {item.name}
                  </Title>
                )}
          </Fragment>
        );
      })}
    </div>
  );
}
