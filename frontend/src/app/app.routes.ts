import { Routes } from '@angular/router';
import { ClientsListComponent } from './components/clients/clients-list';
import { LoginComponent } from './components/login/login';
import { OrdersListComponent } from './components/orders/orders-list';
import { ProductsListComponent } from './components/products/products-list';
import { authGuard, guestGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'products', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'clients', component: ClientsListComponent, canActivate: [authGuard] },
  { path: 'products', component: ProductsListComponent, canActivate: [authGuard] },
  { path: 'orders', component: OrdersListComponent, canActivate: [authGuard] },
];
