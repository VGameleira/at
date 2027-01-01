import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { errorMessage } from '../../models/api';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class LoginComponent {
  readonly submitting = signal(false);
  readonly message = signal('');

  email = '';
  password = '';

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    route: ActivatedRoute,
  ) {
    if (route.snapshot.queryParamMap.has('expired')) {
      this.message.set('Sua sessão expirou. Entre novamente.');
    }
  }

  submit(): void {
    const email = this.email.trim();
    if (!email || !this.password) {
      this.message.set('Informe email e senha.');
      return;
    }

    this.submitting.set(true);
    this.message.set('');
    this.auth.login(email, this.password).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (failure: unknown) => {
        this.submitting.set(false);
        this.message.set(errorMessage(failure, 'Não foi possível entrar.'));
      },
    });
  }
}
