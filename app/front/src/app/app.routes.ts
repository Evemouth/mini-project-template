import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';
import { adminGuard } from './auth/admin.guard';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { Catalog } from './catalog/catalog';
import { PackDetailPage } from './pack-detail/pack-detail';
import { Cart } from './cart/cart';
import { Orders } from './orders/orders';
import { Messages } from './messages/messages';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: '', component: Catalog, canActivate: [authGuard] },
  { path: 'packs/:slug', component: PackDetailPage, canActivate: [authGuard] },
  { path: 'cart', component: Cart, canActivate: [authGuard] },
  { path: 'orders', component: Orders, canActivate: [authGuard] },
  { path: 'messages', component: Messages, canActivate: [authGuard] },
  // anciennes pages supprimées -> redirection vers la nouvelle messagerie (avant :userId !)
  { path: 'messages/inbox', redirectTo: 'messages' },
  { path: 'messages/sent', redirectTo: 'messages' },
  { path: 'messages/compose', redirectTo: 'messages' },
  { path: 'messages/:userId', component: Messages, canActivate: [authGuard] },
  // Admin routes will be loaded from admin.module.ts
  {
    path: 'admin',
    loadChildren: () => import('./admin/admin.module').then(m => m.AdminModule),
    canActivate: [authGuard, adminGuard]
  },
  { path: '**', redirectTo: '' }
];
