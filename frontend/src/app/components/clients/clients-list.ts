import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EMPTY_PAGE_META, errorMessage } from '../../models/api';
import { Client } from '../../models/client';
import { AuthService } from '../../services/auth';
import { ClientsService } from '../../services/clients';
import { PaginationComponent } from '../pagination/pagination';

@Component({
  selector: 'app-clients-list',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  templateUrl: './clients-list.html',
  styleUrl: './clients-list.scss',
})
export class ClientsListComponent implements OnInit {
  readonly clients = signal<Client[]>([]);
  readonly meta = signal(EMPTY_PAGE_META);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly message = signal('');

  search = '';
  editingClientId: number | null = null;
  newClient = { name: '', phone: '', email: '' };

  constructor(
    protected readonly auth: AuthService,
    private readonly clientsService: ClientsService,
  ) {}

  ngOnInit(): void {
    this.loadClients();
  }

  loadClients(page = 1): void {
    this.loading.set(true);
    this.clientsService.getClients({ page, search: this.search.trim() }).subscribe({
      next: ({ data, meta }) => {
        // O último item da página pode ter sido arquivado
        if (data.length === 0 && page > 1) {
          this.loadClients(Math.min(page - 1, meta.lastPage));
          return;
        }
        this.clients.set(data);
        this.meta.set(meta);
        this.loading.set(false);
      },
      error: (failure: unknown) => {
        this.message.set(errorMessage(failure, 'Não foi possível carregar os clientes.'));
        this.loading.set(false);
      },
    });
  }

  startEditClient(client: Client): void {
    this.editingClientId = client.id;
    this.newClient = { name: client.name, phone: client.phone, email: client.email ?? '' };
  }

  cancelEditClient(): void {
    this.editingClientId = null;
    this.newClient = { name: '', phone: '', email: '' };
  }

  submitClient(): void {
    const name = this.newClient.name.trim();
    const phone = this.newClient.phone.trim();
    const email = this.newClient.email.trim() || null;

    if (!name || !phone) {
      this.message.set('Informe nome e telefone do cliente.');
      return;
    }

    const id = this.editingClientId;
    const request$ =
      id !== null
        ? this.clientsService.updateClient(id, { name, phone, email })
        : this.clientsService.createClient({ name, phone, email });

    this.saving.set(true);
    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.message.set(
          id !== null ? 'Cliente atualizado com sucesso.' : 'Cliente cadastrado com sucesso.',
        );
        this.cancelEditClient();
        this.loadClients(this.meta().currentPage);
      },
      error: (failure: unknown) => {
        this.saving.set(false);
        this.message.set(errorMessage(failure, 'Não foi possível salvar o cliente.'));
      },
    });
  }

  archiveClient(client: Client): void {
    if (!confirm(`Arquivar o cliente "${client.name}"? Os pedidos dele serão mantidos.`)) return;

    this.clientsService.archiveClient(client.id).subscribe({
      next: () => {
        if (this.editingClientId === client.id) this.cancelEditClient();
        this.message.set('Cliente arquivado com sucesso.');
        this.loadClients(this.meta().currentPage);
      },
      error: (failure: unknown) => {
        this.message.set(errorMessage(failure, 'Não foi possível arquivar o cliente.'));
      },
    });
  }
}
