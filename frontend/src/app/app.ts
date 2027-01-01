import { Component, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('Sistema de pedidos');

  constructor(
    protected readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  protected logout(): void {
    const leave = () => void this.router.navigateByUrl('/login');
    this.auth.logout().subscribe({ next: leave, error: leave });
  }
}
