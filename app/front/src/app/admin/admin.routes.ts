import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './components/layout/admin-layout.component';
import { AdminDashboardComponent } from './components/dashboard/admin-dashboard.component';
import { PackListComponent } from './components/packs/pack-list.component';
import { PackDetailComponent } from './components/packs/pack-detail.component';
import { PackFormComponent } from './components/packs/pack-form.component';
import { UserDetailComponent } from './components/users/user-detail.component';
import { UserOrdersComponent } from './components/users/user-orders.component';
import { authGuard } from '../auth/auth.guard';

export const adminRoutes: Routes = [
  {
    path: 'admin',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: '',
        component: AdminLayoutComponent,
        children: [
          {
            path: 'dashboard',
            component: AdminDashboardComponent,
            data: { title: 'admin.dashboard', roles: ['ADMIN'] }
          },
          {
            path: 'packs',
            children: [
              {
                path: '',
                component: PackListComponent,
                data: { title: 'admin.packs', roles: ['ADMIN'] }
              },
              {
                path: 'new',
                component: PackFormComponent,
                data: { title: 'admin.add_pack', roles: ['ADMIN'] }
              },
              {
                path: ':id',
                component: PackDetailComponent,
                data: { title: 'admin.pack_details', roles: ['ADMIN'] }
              }
            ]
          },
          {
            path: 'orders',
            loadComponent: () => import('./components/orders/order-list.component').then(m => m.OrderListComponent),
            data: { title: 'admin.orders', roles: ['ADMIN'] }
          },
          {
            path: 'reviews',
            loadComponent: () => import('./components/reviews/review-list.component').then(m => m.ReviewListComponent),
            data: { title: 'admin.reviews', roles: ['ADMIN'] }
          },
          {
            path: 'users',
            children: [
              {
                path: '',
                loadComponent: () => import('./components/users/user-list.component').then(m => m.UserListComponent),
                data: { title: 'admin.users', roles: ['ADMIN'] }
              },
              {
                path: ':id',
                component: UserDetailComponent,
                data: { title: 'admin.user_details', roles: ['ADMIN'] }
              },
              {
                path: ':id/orders',
                component: UserOrdersComponent,
                data: { title: 'admin.orders', roles: ['ADMIN'] }
              }
            ]
          },
          {
            path: 'notifications',
            loadComponent: () => import('./components/notifications/notification-list.component').then(m => m.NotificationListComponent),
            data: { title: 'admin.notifications', roles: ['ADMIN'] }
          },
          {
            path: 'analytics',
            loadComponent: () => import('./components/analytics/admin-analytics.component').then(m => m.AdminAnalyticsComponent),
            data: { title: 'admin.analytics', roles: ['ADMIN'] }
          },
          {
            path: 'settings',
            loadComponent: () => import('./components/settings/admin-settings.component').then(m => m.AdminSettingsComponent),
            data: { title: 'admin.settings', roles: ['ADMIN'] }
          },
          {
            path: '**',
            redirectTo: 'dashboard'
          }
        ]
      }
    ]
  }
];
