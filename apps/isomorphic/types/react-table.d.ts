import '@tanstack/react-table';

declare module '@tanstack/react-table' {
  interface TableMeta<TData extends RowData> {
    handleDeleteRow?: (row: Row<TData>) => void;
    handleEditRow?: (row: Row<TData>) => void;
    handleActivateRow?: (row: Row<TData>) => void;
    handleMultipleDelete?: (row: Row<TData>) => void;
    handleUpdateRow?: (row: Row<TData>, columnId: string, value: unknown) => void;
    handleCancelRow?: (row: TData) => void | Promise<void>;
  }
  interface ColumnMeta<TData extends RowData, TValue> {
    isColumnDraggable?: boolean;
  }
}
