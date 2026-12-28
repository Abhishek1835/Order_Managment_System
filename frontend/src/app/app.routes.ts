import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign In — ProcureFlow',
    data: { animation: 'Login' },
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent)
  },
  {
    path: '403',
    title: 'Access Restricted — ProcureFlow',
    data: { animation: 'Forbidden' },
    loadComponent: () => import('./features/auth/forbidden.component').then((m) => m.ForbiddenComponent)
  },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    title: 'Dashboard — ProcureFlow',
    data: { animation: 'Dashboard' },
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    title: 'My Profile — ProcureFlow',
    data: { animation: 'Profile' },
    loadComponent: () => import('./features/auth/profile.component').then((m) => m.ProfileComponent)
  },
  {
    path: 'delivery-map',
    canActivate: [authGuard, roleGuard('ADMIN', 'MANAGER', 'EXECUTIVE')],
    title: 'Delivery Map — ProcureFlow',
    data: { animation: 'DeliveryMap' },
    loadComponent: () => import('./features/delivery-map/delivery-map.component').then((m) => m.DeliveryMapComponent)
  },
  {
    path: 'users',
    canActivate: [authGuard, roleGuard('ADMIN')],
    title: 'Users — ProcureFlow',
    data: { animation: 'Users' },
    loadComponent: () => import('./features/users/user-list.component').then((m) => m.UserListComponent)
  },
  {
    path: 'contact',
    title: 'Contact & Support — ProcureFlow',
    data: { animation: 'Contact' },
    loadComponent: () => import('./features/contact/contact.component').then((m) => m.ContactComponent)
  },
  {
    path: 'suppliers',
    canActivate: [authGuard, roleGuard('ADMIN', 'MANAGER', 'EXECUTIVE', 'DATA_ADMIN')],
    title: 'Suppliers — ProcureFlow',
    data: { animation: 'Suppliers' },
    loadComponent: () => import('./features/suppliers/supplier-list.component').then((m) => m.SupplierListComponent)
  },
  {
    path: 'suppliers/new',
    canActivate: [authGuard, roleGuard('ADMIN', 'DATA_ADMIN')],
    title: 'New Supplier — ProcureFlow',
    data: { animation: 'SupplierNew' },
    loadComponent: () => import('./features/suppliers/supplier-form.component').then((m) => m.SupplierFormComponent)
  },
  {
    path: 'suppliers/:id/edit',
    canActivate: [authGuard, roleGuard('ADMIN', 'DATA_ADMIN')],
    title: 'Edit Supplier — ProcureFlow',
    data: { animation: 'SupplierEdit' },
    loadComponent: () => import('./features/suppliers/supplier-form.component').then((m) => m.SupplierFormComponent)
  },
  {
    path: 'suppliers/:id',
    canActivate: [authGuard, roleGuard('ADMIN', 'MANAGER', 'EXECUTIVE', 'DATA_ADMIN')],
    title: 'Supplier Detail — ProcureFlow',
    data: { animation: 'SupplierDetail' },
    loadComponent: () => import('./features/suppliers/supplier-detail.component').then((m) => m.SupplierDetailComponent)
  },
  {
    path: 'products',
    canActivate: [authGuard],
    title: 'Products — ProcureFlow',
    data: { animation: 'Products' },
    loadComponent: () => import('./features/products/product-list.component').then((m) => m.ProductListComponent)
  },
  {
    path: 'products/new',
    canActivate: [authGuard, roleGuard('ADMIN', 'DATA_ADMIN')],
    title: 'New Product — ProcureFlow',
    data: { animation: 'ProductNew' },
    loadComponent: () => import('./features/products/product-form.component').then((m) => m.ProductFormComponent)
  },
  {
    path: 'products/:id/edit',
    canActivate: [authGuard, roleGuard('ADMIN', 'DATA_ADMIN')],
    title: 'Edit Product — ProcureFlow',
    data: { animation: 'ProductEdit' },
    loadComponent: () => import('./features/products/product-form.component').then((m) => m.ProductFormComponent)
  },
  {
    path: 'products/:id',
    canActivate: [authGuard],
    title: 'Product Detail — ProcureFlow',
    data: { animation: 'ProductDetail' },
    loadComponent: () => import('./features/products/product-detail.component').then((m) => m.ProductDetailComponent)
  },
  {
    path: 'requisitions',
    canActivate: [authGuard, roleGuard('ADMIN', 'MANAGER', 'EXECUTIVE', 'REQUESTER')],
    title: 'Requisitions — ProcureFlow',
    data: { animation: 'Requisitions' },
    loadComponent: () => import('./features/requisitions/requisition-list.component').then((m) => m.RequisitionListComponent)
  },
  {
    path: 'requisitions/new',
    canActivate: [authGuard, roleGuard('ADMIN', 'REQUESTER')],
    title: 'New Requisition — ProcureFlow',
    data: { animation: 'RequisitionNew' },
    loadComponent: () => import('./features/requisitions/requisition-form.component').then((m) => m.RequisitionFormComponent)
  },
  {
    path: 'requisitions/:id/edit',
    canActivate: [authGuard, roleGuard('ADMIN', 'REQUESTER')],
    title: 'Edit Requisition — ProcureFlow',
    data: { animation: 'RequisitionEdit' },
    loadComponent: () => import('./features/requisitions/requisition-form.component').then((m) => m.RequisitionFormComponent)
  },
  {
    path: 'requisitions/:id/comparison',
    canActivate: [authGuard, roleGuard('ADMIN', 'MANAGER', 'EXECUTIVE')],
    title: 'Quotation Comparison — ProcureFlow',
    data: { animation: 'RequisitionCompare' },
    loadComponent: () => import('./features/quotations/quotation-comparison.component').then((m) => m.QuotationComparisonComponent)
  },
  {
    path: 'requisitions/:id',
    canActivate: [authGuard, roleGuard('ADMIN', 'MANAGER', 'EXECUTIVE', 'REQUESTER')],
    title: 'Requisition Detail — ProcureFlow',
    data: { animation: 'RequisitionDetail' },
    loadComponent: () => import('./features/requisitions/requisition-detail.component').then((m) => m.RequisitionDetailComponent)
  },
  {
    path: 'quotations',
    canActivate: [authGuard, roleGuard('ADMIN', 'MANAGER', 'EXECUTIVE')],
    title: 'Quotations — ProcureFlow',
    data: { animation: 'Quotations' },
    loadComponent: () => import('./features/quotations/quotation-list.component').then((m) => m.QuotationListComponent)
  },
  {
    path: 'quotations/new',
    canActivate: [authGuard, roleGuard('ADMIN', 'EXECUTIVE')],
    title: 'New Quotation — ProcureFlow',
    data: { animation: 'QuotationNew' },
    loadComponent: () => import('./features/quotations/quotation-form.component').then((m) => m.QuotationFormComponent)
  },
  {
    path: 'quotations/:id/edit',
    canActivate: [authGuard, roleGuard('ADMIN', 'EXECUTIVE')],
    title: 'Edit Quotation — ProcureFlow',
    data: { animation: 'QuotationEdit' },
    loadComponent: () => import('./features/quotations/quotation-form.component').then((m) => m.QuotationFormComponent)
  },
  {
    path: 'purchase-orders',
    canActivate: [authGuard, roleGuard('ADMIN', 'MANAGER', 'EXECUTIVE')],
    title: 'Purchase Orders — ProcureFlow',
    data: { animation: 'PurchaseOrders' },
    loadComponent: () => import('./features/purchase-orders/po-list.component').then((m) => m.PoListComponent)
  },
  {
    path: 'purchase-orders/new',
    canActivate: [authGuard, roleGuard('ADMIN', 'EXECUTIVE')],
    title: 'New Purchase Order — ProcureFlow',
    data: { animation: 'PoNew' },
    loadComponent: () => import('./features/purchase-orders/po-form.component').then((m) => m.PoFormComponent)
  },
  {
    path: 'purchase-orders/:id',
    canActivate: [authGuard, roleGuard('ADMIN', 'MANAGER', 'EXECUTIVE')],
    title: 'Purchase Order Detail — ProcureFlow',
    data: { animation: 'PoDetail' },
    loadComponent: () => import('./features/purchase-orders/po-detail.component').then((m) => m.PoDetailComponent)
  },
  {
    path: 'style-guide',
    canActivate: [authGuard],
    title: 'Design System — ProcureFlow',
    data: { animation: 'StyleGuide' },
    loadComponent: () => import('./features/style-guide/style-guide.component').then((m) => m.StyleGuideComponent)
  },
  {
    path: '**',
    title: 'Page Not Found — ProcureFlow',
    data: { animation: 'NotFound' },
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent)
  }
];
