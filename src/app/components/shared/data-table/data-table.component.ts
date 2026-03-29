import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnChanges,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  MatTableModule,
  MatTableDataSource,
} from '@angular/material/table';
import {
  MatPaginatorModule,
  PageEvent,
} from '@angular/material/paginator';
import {
  MatSortModule,
  Sort,
} from '@angular/material/sort';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

export interface TableColumn {
  key: string;
  label: string;
  width?: string;
  sortable?: boolean;
  searchable?: boolean;
  formatter?: (value: any, row: any) => string;
  template?: 'badge' | 'date' | 'currency' | 'text';
  badgeColor?: (value: any) => string;
  hidden?: boolean;
}

export interface PaginationConfig {
  pageSize: number;
  maxButtons?: number;
}

export interface TableAction {
  type: string;
  icon: string;
  label: string;
  color?: string;
  confirmation?: boolean;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatInputModule,
    MatFormFieldModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.css',
})
export class DataTableComponent implements OnInit, OnChanges {
  @Input() data: any[] = [];
  @Input() columns: TableColumn[] = [];
  @Input() actions: TableAction[] = [];
  @Input() loading = false;
  @Input() paginationConfig: PaginationConfig = { pageSize: 20 };
  @Input() searchKeys: string[] = [];
  @Input() showExportButton = false;
  @Input() showColumnSelector = false;
  @Input() exportFileName = 'data';
  @Input() emptyMessage = 'No hay datos disponibles';

  @Output() actionTriggered = new EventEmitter<{
    action: TableAction;
    row: any;
    rowIndex: number;
  }>();

  dataSource = new MatTableDataSource<any>([]);
  filteredData: any[] = [];
  visibleColumns: TableColumn[] = [];
  searchTerm = '';
  Math = Math;

  displayedColumns: string[] = [];

  ngOnInit() {
    this.updateVisibleColumns();
    this.updateTableData();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['data']) {
      this.updateTableData();
    }
    if (changes['columns']) {
      this.updateVisibleColumns();
    }
  }

  updateVisibleColumns() {
    this.visibleColumns = this.columns.filter((c) => !c.hidden);
    this.displayedColumns = [
      ...this.visibleColumns.map((c) => c.key),
      ...(this.actions.length > 0 ? ['actions'] : []),
    ];
  }

  updateTableData() {
    this.filteredData = this.data;
    if (this.searchTerm) {
      this.filteredData = this.data.filter((row) =>
        this.searchKeys.some((key) => {
          const value = row[key];
          return (
            value &&
            value
              .toString()
              .toLowerCase()
              .includes(this.searchTerm.toLowerCase())
          );
        })
      );
    }
    this.dataSource = new MatTableDataSource(this.filteredData);
  }

  onSearchChange(term: string) {
    this.searchTerm = term;
    this.updateTableData();
  }

  onAction(
    action: TableAction,
    row: any,
    rowIndex: number
  ) {
    this.actionTriggered.emit({
      action,
      row,
      rowIndex,
    });
  }

  formatValue(value: any, column: TableColumn, row: any): string {
    if (column.formatter) {
      return column.formatter(value, row);
    }

    switch (column.template) {
      case 'date':
        return value
          ? format(new Date(value), 'dd/MM/yyyy HH:mm')
          : '-';
      case 'currency':
        return value
          ? `$${Number(value).toLocaleString('es-CO')}`
          : '$0';
      default:
        return value?.toString() ?? '-';
    }
  }

  getBadgeClass(column: TableColumn, value: any): string {
    if (column.badgeColor) {
      return column.badgeColor(value);
    }
    return 'badge-secondary';
  }

  toggleColumn(column: TableColumn) {
    column.hidden = !column.hidden;
    this.updateVisibleColumns();
  }

  isColumnVisible(column: TableColumn): boolean {
    return !column.hidden;
  }

  exportToExcel() {
    const ws = XLSX.utils.json_to_sheet(this.filteredData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    XLSX.writeFile(wb, `${this.exportFileName}.xlsx`);
  }

  exportToCSV() {
    const ws = XLSX.utils.json_to_sheet(this.filteredData);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${this.exportFileName}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  }
}
