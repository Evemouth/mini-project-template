import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';
import { adminGuard } from './auth/admin.guard';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { Catalog } from './catalog/catalog';
import { PackDetailPage } from './pack-detail/pack-detail';
import { Cart } from './cart/cart';
import { Orders } from './orders/orders';
import { AdminPackList } from './admin/admin-pack-list';
import { AdminPackForm } from './admin/admin-pack-form';
import { AdminOrderList } from './admin/admin-order-list';
import { AdminReviewList } from './admin/admin-review-list';
import { MessageInbox } from './messaging/message-inbox/message-inbox';
import { MessageSent } from './messaging/message-sent/message-sent';
import { MessageComposer } from './messaging/message-composer/message-composer';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: '', component: Catalog, canActivate: [authGuard] },
  { path: 'packs/:slug', component: PackDetailPage, canActivate: [authGuard] },
  { path: 'cart', component: Cart, canActivate: [authGuard] },
  { path: 'orders', component: Orders, canActivate: [authGuard] },
  { path: 'admin/packs', component: AdminPackList, canActivate: [authGuard, adminGuard] },
  { path: 'admin/packs/new', component: AdminPackForm, canActivate: [authGuard, adminGuard] },
  { path: 'admin/packs/:id/edit', component: AdminPackForm, canActivate: [authGuard, adminGuard] },
  { path: 'admin/orders', component: AdminOrderList, canActivate: [authGuard, adminGuard] },
  { path: 'admin/reviews', component: AdminReviewList, canActivate: [authGuard, adminGuard] },
  { path: 'messages/inbox', component: MessageInbox, canActivate: [authGuard] },
  { path: 'messages/sent', component: MessageSent, canActivate: [authGuard] },
  { path: 'messages/compose', component: MessageComposer, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
