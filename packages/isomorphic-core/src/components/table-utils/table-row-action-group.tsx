"use client";

import EyeIcon from "@core/components/icons/eye";
import PencilIcon from "@core/components/icons/pencil";
import { ActionIcon, Flex, Tooltip } from "rizzui";
import Link from "next/link";
import cn from "@core/utils/class-names";
import DeletePopover from "../delete-popover";

export default function TableRowActionGroup({
  onDelete,
  onEdit,
  onActivate,
  editUrl = "#",
  viewUrl = "#",
  deletePopoverTitle = "Delete item",
  deletePopoverDescription = "Are you sure you want to delete this item?",
  className,
}: {
  onDelete?: () => void;
  onEdit?: () => void;
  onActivate?: () => void | Promise<void>;
  editUrl?: string;
  viewUrl?: string;
  deletePopoverTitle?: string;
  deletePopoverDescription?: string;
  className?: string;
}) {
  return (
    <Flex align="center" justify="end" gap="3" className={cn("pe-3", className)}>
      {/* ✏️ Editar */}
      <Tooltip size="sm" content="Editar" placement="top" color="invert">
        {onEdit ? (
          <ActionIcon as="button" onClick={onEdit} size="sm" variant="outline">
            <PencilIcon className="size-4" />
          </ActionIcon>
        ) : (
          <Link href={editUrl}>
            <ActionIcon as="span" size="sm" variant="outline">
              <PencilIcon className="size-4" />
            </ActionIcon>
          </Link>
        )}
      </Tooltip>

      {/* 👁 Reactivar (siempre) */}
      <Tooltip size="sm" content="Reactivar" placement="top" color="invert">
        {onActivate ? (
          <ActionIcon
            as="button"
            onClick={onActivate}
            size="sm"
            variant="outline"
            aria-label="Reactivar"
          >
            <EyeIcon className="size-4" />
          </ActionIcon>
        ) : (
          <Link href={viewUrl}>
            <ActionIcon as="span" size="sm" variant="outline" aria-label="Reactivar">
              <EyeIcon className="size-4" />
            </ActionIcon>
          </Link>
        )}
      </Tooltip>

      {/* 🗑 Desactivar */}
      <Tooltip size="sm" content="Desactivar" placement="top" color="invert">
        <div>
          <DeletePopover
            title={deletePopoverTitle}
            description={deletePopoverDescription}
            onDelete={onDelete}
          />
        </div>
      </Tooltip>
    </Flex>
  );
}
