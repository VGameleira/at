import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EMPTY_PAGE_META, errorMessage } from '../../models/api';
import { Product } from '../../models/product';
import { AuthService } from '../../services/auth';
import { ProductsService } from '../../services/products';
import { PaginationComponent } from '../pagination/pagination';

@Component({
  selector: 'app-products-list',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  templateUrl: './products-list.html',
  styleUrl: './products-list.scss',
})
export class ProductsListComponent implements OnInit {
  readonly products = signal<Product[]>([]);
  readonly meta = signal(EMPTY_PAGE_META);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly message = signal('');

  search = '';
  editingProductId: number | null = null;
  newProduct = { name: '', price: 0, description: '', isActive: true };

  constructor(
    protected readonly auth: AuthService,
    private readonly productsService: ProductsService,
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(page = 1): void {
    this.loading.set(true);
    this.productsService.getProducts({ page, search: this.search.trim() }).subscribe({
      next: ({ data, meta }) => {
        // O último item da página pode ter sido arquivado
        if (data.length === 0 && page > 1) {
          this.loadProducts(Math.min(page - 1, meta.lastPage));
          return;
        }
        this.products.set(data);
        this.meta.set(meta);
        this.loading.set(false);
      },
      error: (failure: unknown) => {
        this.message.set(errorMessage(failure, 'Não foi possível carregar os produtos.'));
        this.loading.set(false);
      },
    });
  }

  startEditProduct(product: Product): void {
    this.editingProductId = product.id;
    this.newProduct = {
      name: product.name,
      price: product.price,
      description: product.description ?? '',
      isActive: product.isActive,
    };
  }

  cancelEditProduct(): void {
    this.editingProductId = null;
    this.newProduct = { name: '', price: 0, description: '', isActive: true };
  }

  submitProduct(): void {
    const name = this.newProduct.name.trim();
    const price = Number(this.newProduct.price);

    if (!name || Number.isNaN(price) || price <= 0) {
      this.message.set('Informe nome e preço válidos para o produto.');
      return;
    }

    const id = this.editingProductId;
    const payload = {
      name,
      price,
      description: this.newProduct.description.trim() || null,
      isActive: this.newProduct.isActive,
    };
    const request$ =
      id !== null
        ? this.productsService.updateProduct(id, payload)
        : this.productsService.createProduct(payload);

    this.saving.set(true);
    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.message.set(
          id !== null ? 'Produto atualizado com sucesso.' : 'Produto cadastrado com sucesso.',
        );
        this.cancelEditProduct();
        this.loadProducts(this.meta().currentPage);
      },
      error: (failure: unknown) => {
        this.saving.set(false);
        this.message.set(errorMessage(failure, 'Não foi possível salvar o produto.'));
      },
    });
  }

  toggleStatus(product: Product): void {
    this.productsService.updateStatus(product.id, !product.isActive).subscribe({
      next: (updated) => {
        this.products.update((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        );
        if (this.editingProductId === updated.id) this.newProduct.isActive = updated.isActive;
        this.message.set(`Produto ${updated.isActive ? 'ativado' : 'desativado'} com sucesso.`);
      },
      error: (failure: unknown) => {
        this.message.set(errorMessage(failure, 'Não foi possível alterar o status do produto.'));
      },
    });
  }

  archiveProduct(product: Product): void {
    if (!confirm(`Arquivar o produto "${product.name}"? Os pedidos com ele serão mantidos.`)) {
      return;
    }

    this.productsService.archiveProduct(product.id).subscribe({
      next: () => {
        if (this.editingProductId === product.id) this.cancelEditProduct();
        this.message.set('Produto arquivado com sucesso.');
        this.loadProducts(this.meta().currentPage);
      },
      error: (failure: unknown) => {
        this.message.set(errorMessage(failure, 'Não foi possível arquivar o produto.'));
      },
    });
  }
}
