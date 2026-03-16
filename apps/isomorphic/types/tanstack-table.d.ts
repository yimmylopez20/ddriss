import '@tanstack/table-core';
import '@tanstack/react-table';

declare module '@tanstack/table-core' {
  interface TableMeta<TData extends import('@tanstack/table-core').RowData> {
    stockCap?: number;
    lowThreshold?: number;
    handleDeleteRow?: (row: TData) => void;
  }
}
declare module '@tanstack/react-table' {
  interface TableMeta<TData extends import('@tanstack/table-core').RowData> {
    stockCap?: number;
    lowThreshold?: number;
    handleDeleteRow?: (row: TData) => void;
  }
}
