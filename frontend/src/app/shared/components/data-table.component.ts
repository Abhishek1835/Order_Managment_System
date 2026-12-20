import { CommonModule } from '@angular/common';
import { Component, ContentChild, EventEmitter, Input, OnDestroy, OnInit, Output, TemplateRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { EmptyStateComponent } from './empty-state.component';
import { SkeletonLoaderComponent } from './skeleton-loader.component';

export interface TableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, FormsModule, SkeletonLoaderComponent, EmptyStateComponent],
  template: `
    <div class="table-shell cream-card">
      <div class="table-toolbar">
        <div class="search-box">
          <span class="material-icons-round search-icon">search</span>
          <input type="text"
                 class="input-cream search-input"
                 [placeholder]="searchPlaceholder"
                 [ngModel]="searchTerm"
                 (ngModelChange)="onSearchInput($event)" />
        </div>
        <div class="toolbar-extra">
          <ng-content select="[table-filters]"></ng-content>
        </div>
      </div>

      <app-skeleton-loader *ngIf="loading" [rows]="6" [height]="44"></app-skeleton-loader>

      <div class="table-scroll" *ngIf="!loading && rows.length > 0">
        <table class="cream-table">
          <thead>
            <tr>
              <th *ngFor="let col of columns"
                  [class.sortable]="col.sortable"
                  [style.text-align]="col.align || 'left'"
                  (click)="col.sortable && toggleSort(col.key)">
                <span class="th-inner" [style.justify-content]="col.align === 'right' ? 'flex-end' : col.align === 'center' ? 'center' : 'flex-start'">
                  {{ col.label }}
                  <span class="material-icons-round sort-icon" *ngIf="col.sortable">
                    {{ sortKey === col.key ? (sortDir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more' }}
                  </span>
                </span>
              </th>
              <th class="actions-col" *ngIf="hasActions">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of rows"
                class="stagger-row"
                [class.overdue-row]="isRowOverdue ? isRowOverdue(row) : false">
              <ng-container *ngTemplateOutlet="rowTemplate; context: { $implicit: row }"></ng-container>
            </tr>
          </tbody>
        </table>
      </div>

      <app-empty-state *ngIf="!loading && rows.length === 0"
                       [icon]="emptyIcon"
                       [title]="emptyTitle"
                       [message]="emptyMessage">
      </app-empty-state>

      <div class="table-footer" *ngIf="!loading && totalElements > 0">
        <span class="muted-text footer-meta">
          Showing {{ rangeStart }}–{{ rangeEnd }} of {{ totalElements }} records
        </span>
        <div class="pager">
          <button type="button" class="btn-secondary-soft pager-btn"
                  [disabled]="page <= 0"
                  (click)="pageChange.emit(page - 1)">
            <span class="material-icons-round">chevron_left</span>
          </button>
          <span class="page-indicator">Page {{ page + 1 }} of {{ Math.max(totalPages, 1) }}</span>
          <button type="button" class="btn-secondary-soft pager-btn"
                  [disabled]="page + 1 >= totalPages"
                  (click)="pageChange.emit(page + 1)">
            <span class="material-icons-round">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .table-shell {
      padding: var(--space-4);
    }
    .table-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-3);
      margin-bottom: var(--space-4);
      flex-wrap: wrap;
    }
    .search-box {
      position: relative;
      flex: 1;
      min-width: 220px;
      max-width: 360px;
    }
    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 18px;
      color: var(--text-muted);
      pointer-events: none;
    }
    .search-input {
      padding-left: 38px;
    }
    .toolbar-extra {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }
    .table-scroll {
      overflow-x: auto;
      border-radius: var(--radius-input);
      border: 1px solid var(--border);
    }
    .cream-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--text-sm);
    }
    .cream-table thead th {
      background: var(--surface-alt);
      color: var(--text-muted);
      font-size: var(--text-xs);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 12px 14px;
      border-bottom: 1px solid var(--border);
      white-space: nowrap;
      user-select: none;
    }
    .cream-table thead th.sortable {
      cursor: pointer;
    }
    .cream-table thead th.sortable:hover {
      color: var(--text);
    }
    .th-inner {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .sort-icon {
      font-size: 15px;
      opacity: 0.7;
    }
    .cream-table tbody ::ng-deep td {
      padding: 13px 14px;
      border-bottom: 1px solid var(--border);
      color: var(--text);
      vertical-align: middle;
    }
    .cream-table tbody tr:last-child ::ng-deep td {
      border-bottom: none;
    }
    .cream-table tbody tr {
      transition: background-color var(--duration-fast) ease;
    }
    .cream-table tbody tr:hover {
      background: var(--surface-alt);
    }
    .actions-col {
      text-align: right !important;
      width: 1%;
    }
    .table-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-3);
      margin-top: var(--space-4);
      flex-wrap: wrap;
    }
    .footer-meta {
      font-size: var(--text-xs);
    }
    .pager {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }
    .pager-btn {
      padding: 6px 8px;
    }
    .pager-btn .material-icons-round {
      font-size: 18px;
    }
    .page-indicator {
      font-size: var(--text-xs);
      color: var(--text-muted);
      padding: 0 6px;
    }
  `]
})
export class DataTableComponent implements OnInit, OnDestroy {
  readonly Math = Math;

  @Input() columns: TableColumn[] = [];
  @Input() rows: any[] = [];
  @Input() loading = false;
  @Input() searchPlaceholder = 'Search...';
  @Input() searchTerm = '';
  @Input() sortKey = '';
  @Input() sortDir: 'asc' | 'desc' = 'desc';
  @Input() page = 0;
  @Input() size = 10;
  @Input() totalElements = 0;
  @Input() totalPages = 0;
  @Input() hasActions = true;
  @Input() emptyIcon = 'inbox';
  @Input() emptyTitle = 'No matching records';
  @Input() emptyMessage = 'Adjust your filters or add a new record to get started.';
  @Input() isRowOverdue?: (row: any) => boolean;

  @Output() searchChange = new EventEmitter<string>();
  @Output() sortChange = new EventEmitter<{ key: string; dir: 'asc' | 'desc' }>();
  @Output() pageChange = new EventEmitter<number>();

  @ContentChild(TemplateRef) rowTemplate!: TemplateRef<any>;

  private search$ = new Subject<string>();
  private sub?: Subscription;

  ngOnInit(): void {
    this.sub = this.search$
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((term) => this.searchChange.emit(term));
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  onSearchInput(value: string): void {
    this.searchTerm = value;
    this.search$.next(value);
  }

  toggleSort(key: string): void {
    if (this.sortKey === key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDir = 'asc';
    }
    this.sortChange.emit({ key: this.sortKey, dir: this.sortDir });
  }

  get rangeStart(): number {
    return this.totalElements === 0 ? 0 : this.page * this.size + 1;
  }

  get rangeEnd(): number {
    return Math.min((this.page + 1) * this.size, this.totalElements);
  }
}
