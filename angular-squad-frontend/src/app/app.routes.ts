import { Routes } from '@angular/router';
import { Chat } from './chat/chat';
import { NotificationComponent } from './components/notification/notification';
import { authGuard } from './guards/auth.guard';
import { Dashboard } from './pages/dashboard/dashboard';
import { DataBarang } from './pages/data-barang/data-barang';
import { DokterDashboard } from './pages/dokter-dashboard/dokter-dashboard';
import { MenuManagement } from './pages/menu-management/menu-management';
import { Login } from './pages/login/login';
import { MasterDataComponent } from './master-data/master-data';
import { Settings } from './pages/settings/settings';
import { TransaksiPenjualanComponent } from './transaksi-penjualan/transaksi-penjualan';
import { UserManagement } from './pages/user-management/user-management';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'signalr', component: NotificationComponent, canActivate: [authGuard] },
  { path: 'chat', component: Chat, canActivate: [authGuard] },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'data-barang', component: DataBarang, canActivate: [authGuard] },
  { path: 'crud-features', component: MenuManagement, canActivate: [authGuard] },
  { path: 'master-data', component: MasterDataComponent, canActivate: [authGuard] },
  { path: 'uas', pathMatch: 'full', redirectTo: 'master-data' },
  { path: 'transaksi-penjualan', component: TransaksiPenjualanComponent, canActivate: [authGuard] },
  { path: 'barang', component: DataBarang, canActivate: [authGuard] },
  { path: 'master-detail', pathMatch: 'full', component: DokterDashboard, canActivate: [authGuard] },
  { path: 'master-detail/:id', component: DokterDashboard, canActivate: [authGuard] },
  { path: 'user-management', component: UserManagement, canActivate: [authGuard] },
  { path: 'users', component: UserManagement, canActivate: [authGuard] },
  { path: 'settings', component: Settings, canActivate: [authGuard] },
  { path: '**', redirectTo: 'dashboard' },
];
