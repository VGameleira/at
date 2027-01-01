import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EMPTY_PAGE_META, errorCode, errorMessage } from '../../models/api';
import { Client } from '../../models/client';
import { Order, OrderStatus } from '../../models/order';
import { Product } from '../../models/product';
import { ClientsService } from '../../services/clients';
import { OrdersService } from '../../services/orders';
import { ProductsService } from '../../services/products';
import { PaginationComponent } from '../pagination/pagination';

/** Máximo aceito pela API. Além disso, o usuário refina pela busca */
const OPTIONS_LIMIT = 100;

@Component({
  selector: 'app-orders-list',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  templateUrl: './orders-list.html',
  styleUrl: './orders-list.scss',
})
export class OrdersListComponent implements OnInit {
  readonly orders = signal<Order[]>([]);
  readonly meta = signal(EMPTY_PAGE_META);
  readonly clients = signal<Client[]>([]);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly message = signal('');

  search = '';
  statusFilter: OrderStatus | '' = '';

  clientSearch = '';
  productSearch = '';
  selectedClientId = 0;
  selectedProductId = 0;
  selectedQuantity = 1;
  draftItems: Array<{ productId: number; name: string; quantity: number }> = [];

  readonly statuses: OrderStatus[] = ['pending', 'preparing', 'ready', 'finished', 'cancelled'];
  readonly statusLabels: Record<OrderStatus, string> = {
    pending: 'Pendente',
    preparing: 'Em preparo',
    ready: 'Pronto',
    finished: 'Finalizado',
    cancelled: 'Cancelado',
  };
  readonly actionLabels: Record<OrderStatus, string> = {
    pending: 'Voltar para pendente',
    preparing: 'Iniciar preparo',
    ready: 'Marcar como pronto',
    finished: 'Finalizar',
    cancelled: 'Cancelar pedido',
  };

  constructor(
    private readonly ordersService: OrdersService,
    private readonly clientsService: ClientsService,
    private readonly productsService: ProductsService,
  ) {}

  ngOnInit(): void {
    this.loadClients();
    this.loadProducts();
    this.loadOrders();
  }

  loadClients(): void {
    this.selectedClientId = 0;
    this.clientsService
      .getClients({ limit: OPTIONS_LIMIT, search: this.clientSearch.trim() })
      .subscribe({
        next: ({ data }) => this.clients.set(data),
        error: (failure: unknown) =>
          this.message.set(errorMessage(failure, 'Não foi possível carregar os clientes.')),
      });
  }

  loadProducts(): void {
    this.selectedProductId = 0;
    this.productsService
      .getProducts({ limit: OPTIONS_LIMIT, status: 'active', search: this.productSearch.trim() })
      .subscribe({
        next: ({ data }) => this.products.set(data),
        error: (failure: unknown) =>
          this.message.set(errorMessage(failure, 'Não foi possível carregar os produtos ativos.')),
      });
  }

  loadOrders(page = 1): void {
    this.loading.set(true);
    this.ordersService
      .getOrders({
        page,
        search: this.search.trim(),
        ...(this.statusFilter ? { status: this.statusFilter } : {}),
      })
      .subscribe({
        next: ({ data, meta }) => {
          this.orders.set(data);
          this.meta.set(meta);
          this.loading.set(false);
        },
        error: (failure: unknown) => {
          this.loading.set(false);
          this.message.set(errorMessage(failure, 'Não foi possível carregar os pedidos.'));
        },
      });
  }

  addItem(): void {
    const product = this.products().find((item) => item.id === this.selectedProductId);
    if (!product) {
      this.message.set('Selecione um produto para adicionar ao pedido.');
      return;
    }

    if (!Number.isInteger(this.selectedQuantity) || this.selectedQuantity <= 0) {
      this.message.set('A quantidade deve ser um número inteiro maior que zero.');
      return;
    }

    const existing = this.draftItems.find((item) => item.productId === product.id);
    if (existing) {
      existing.quantity += this.selectedQuantity;
    } else {
      this.draftItems.push({
        productId: product.id,
        name: product.name,
        quantity: this.selectedQuantity,
      });
    }

    this.selectedProductId = 0;
    this.selectedQuantity = 1;
    this.message.set('Item adicionado ao pedido.');
  }

  removeItem(productId: number): void {
    this.draftItems = this.draftItems.filter((item) => item.productId !== productId);
  }

  submitOrder(): void {
    if (!this.selectedClientId) {
      this.message.set('Selecione um cliente para criar o pedido.');
      return;
    }

    if (this.draftItems.length === 0) {
      this.message.set('Adicione ao menos um item ao pedido.');
      return;
    }

    this.saving.set(true);
    this.ordersService
      .createOrder({
        clientId: this.selectedClientId,
        items: this.draftItems.map(({ productId, quantity }) => ({ productId, quantity })),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.selectedClientId = 0;
          this.draftItems = [];
          this.message.set('Pedido criado com sucesso.');
          this.loadOrders();
        },
        error: (failure: unknown) => {
          this.saving.set(false);
          this.message.set(errorMessage(failure, 'Não foi possível criar o pedido.'));
        },
      });
  }

  updateStatus(order: Order, status: OrderStatus): void {
    if (
      status === 'cancelled' &&
      !confirm(`Cancelar o pedido #${order.id}? Não há como desfazer.`)
    ) {
      return;
    }

    this.ordersService.updateStatus(order.id, status).subscribe({
      next: (updatedOrder) => {
        this.orders.update((current) =>
          current.map((item) => (item.id === updatedOrder.id ? updatedOrder : item)),
        );
        this.message.set(
          `Pedido #${updatedOrder.id} atualizado para "${this.statusLabels[updatedOrder.status]}".`,
        );
      },
      error: (failure: unknown) => {
        this.message.set(errorMessage(failure, 'Não foi possível atualizar o status do pedido.'));
        // Outra pessoa já mudou este pedido
        if (errorCode(failure) === 'INVALID_STATUS_TRANSITION') {
          this.loadOrders(this.meta().currentPage);
        }
      },
    });
  }
}
