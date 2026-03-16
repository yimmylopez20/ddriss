"use client";

import EyeIcon from "@core/components/icons/eye";
import PencilIcon from "@core/components/icons/pencil";
import ExchangeIcon from "@core/components/icons/exchange";
import { ActionIcon, Flex, Tooltip, Popover, Button, Title, Text } from "rizzui";
import Link from "next/link";
import cn from "@core/utils/class-names";
import DeletePopover from "../delete-popover";

export default function TableRowActionGroup({
  onDelete,
  editUrl = "#",
  viewUrl = "#",
  onActivate,
  onExchange,
  onEdit,
  deletePopoverTitle = "Delete the appointment",
  deletePopoverDescription = "Are you sure you want to delete this item?",
  activatePopoverTitle = "Activar usuario",
  activatePopoverDescription = "¿Está seguro que desea activar el usuario?",
  className,
}: {
  onDelete?: () => void;
  onExchange?: () => void | Promise<void>;
  editUrl?: string;
  viewUrl?: string;
  onActivate?: () => void | Promise<void>;
  onEdit?: () => void | Promise<void>;
  deletePopoverTitle?: string;
  deletePopoverDescription?: string;
  activatePopoverTitle?: string;
  activatePopoverDescription?: string;
  className?: string;
}) {
  return (
    <Flex
      align="center"
      justify="end"
      gap="3"
      className={cn("pe-3", className)}
    >
      <Tooltip size="sm" content="Editar usuario" placement="top" color="invert">
        {onEdit ? (
          <ActionIcon
            as="button"
            onClick={onEdit}
            size="sm"
            variant="outline"
            aria-label="Editar usuario"
          >
            <PencilIcon className="size-4" />
          </ActionIcon>
        ) : (
          <Link href={editUrl}>
            <ActionIcon
              as="span"
              size="sm"
              variant="outline"
              aria-label="Editar usuario"
            >
              <PencilIcon className="size-4" />
            </ActionIcon>
          </Link>
        )}
      </Tooltip>
      <Tooltip size="sm" content={onActivate ? "Activar usuario" : "Activar usuario"} placement="top" color="invert">
        {onActivate ? (
          <Popover placement="left">
            <Popover.Trigger>
              <ActionIcon
                as="button"
                size="sm"
                variant="outline"
                aria-label="Activar usuario"
              >
                <EyeIcon className="size-4" />
              </ActionIcon>
            </Popover.Trigger>
            <Popover.Content className="z-10">
              {({ setOpen }) => (
                <div className="w-60 pb-2 pt-1 text-left rtl:text-right">
                  <Title as="h6" className="mb-0.5 flex items-start text-sm text-gray-700 sm:items-center">
                    {activatePopoverTitle}
                  </Title>
                  <Text className="mb-2 leading-relaxed text-gray-500">
                    {activatePopoverDescription}
                  </Text>
                  <div className="flex items-center justify-end">
                    <Button
                      size="sm"
                      className="me-1.5 h-7"
                      onClick={() => {
                        (onActivate as any)();
                        setOpen(false);
                      }}
                    >
                      Sí
                    </Button>
                    <Button size="sm" variant="outline" className="h-7" onClick={() => setOpen(false)}>
                      No
                    </Button>
                  </div>
                </div>
              )}
            </Popover.Content>
          </Popover>
        ) : (
          <ActionIcon
            as="span"
            size="sm"
            variant="outline"
            aria-label="Usuario activo"
            className="opacity-50 cursor-not-allowed"
          >
            <EyeIcon className="size-4" />
          </ActionIcon>
        )}
      </Tooltip>
      <Tooltip size="sm" content="Reiniciar contraseña" placement="top" color="invert">
        {typeof onExchange === 'function' ? (
          <Popover placement="left">
            <Popover.Trigger>
              <ActionIcon
                as="button"
                size="sm"
                variant="outline"
                aria-label="Reiniciar contraseña"
              >
                <ExchangeIcon className="size-4" />
              </ActionIcon>
            </Popover.Trigger>
            <Popover.Content className="z-10">
              {({ setOpen }) => (
                <div className="w-60 pb-2 pt-1 text-left rtl:text-right">
                  <Title as="h6" className="mb-0.5 flex items-start text-sm text-gray-700 sm:items-center">
                    Reiniciar contraseña
                  </Title>
                  <Text className="mb-2 leading-relaxed text-gray-500">
                    ¿Está seguro de que desea reiniciar la contraseña?
                  </Text>
                  <div className="flex items-center justify-end">
                    <Button
                      size="sm"
                      className="me-1.5 h-7"
                      onClick={() => {
                        (onExchange as any)();
                        setOpen(false);
                      }}
                    >
                      Sí
                    </Button>
                    <Button size="sm" variant="outline" className="h-7" onClick={() => setOpen(false)}>
                      No
                    </Button>
                  </div>
                </div>
              )}
            </Popover.Content>
          </Popover>
        ) : (
          <ActionIcon as="span" size="sm" variant="outline" aria-label="Reiniciar contraseña">
            <ExchangeIcon className="size-4" />
          </ActionIcon>
        )}
      </Tooltip>
      <Tooltip size="sm" content="Desactivar usuario" placement="top" color="invert">
        {onDelete ? (
          <span>
            <DeletePopover
              title={deletePopoverTitle}
              description={deletePopoverDescription}
              onDelete={onDelete}
            />
          </span>
        ) : (
          <ActionIcon as="span" size="sm" variant="outline" aria-label="Usuario inactivo" className="opacity-50 cursor-not-allowed">
            {/* disabled trash */}
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M8 6v14a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </ActionIcon>
        )}
      </Tooltip>
    </Flex>
  );
}
