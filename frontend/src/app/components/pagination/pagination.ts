import { Component, input, output } from '@angular/core';
import { PageMeta } from '../../models/api';

@Component({
  selector: 'app-pagination',
  template: `
    @if (meta().lastPage > 1) {
      <nav aria-label="Paginação">
        <button
          type="button"
          [disabled]="disabled() || meta().currentPage <= 1"
          (click)="pageChange.emit(meta().currentPage - 1)"
        >
          Anterior
        </button>
        <span>Página {{ meta().currentPage }} de {{ meta().lastPage }}</span>
        <button
          type="button"
          [disabled]="disabled() || meta().currentPage >= meta().lastPage"
          (click)="pageChange.emit(meta().currentPage + 1)"
        >
          Próxima
        </button>
      </nav>
    }
  `,
  styles: `
    nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-top: 1rem;
      color: #374151;
    }

    button {
      border: 1px solid #d1d5db;
      border-radius: 10px;
      background: #fff;
      color: #374151;
      padding: 0.5rem 0.9rem;
      font-weight: 700;
      cursor: pointer;
    }

    button:disabled {
      opacity: 0.5;
      cursor: default;
    }
  `,
})
export class PaginationComponent {
  readonly meta = input.required<PageMeta>();
  readonly disabled = input(false);
  readonly pageChange = output<number>();
}
