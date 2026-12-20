import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Dashboard — Procurement',
    data: { animation: 'Dashboard' },
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
  },
  {
    path: 'suppliers',
    title: 'Suppliers — Procurement',
    data: { animation: 'Suppliers' },
    loadComponent: () => import('./features/suppliers/supplier-list.component').then((m) => m.SupplierListComponent)
  },
  {
    path: 'suppliers/new',
    title: 'New Supplier — Procurement',
    data: { animation: 'SupplierNew' },
    loadComponent: () => import('./features/suppliers/supplier-form.component').then((m) => m.SupplierFormComponent)
  },
  {
    path: 'suppliers/:id/edit',
    title: 'Edit Supplier — Procurement',
    data: { animation: 'SupplierEdit' },
    loadComponent: () => import('./features/suppliers/supplier-form.component').then((m) => m.SupplierFormComponent)
  },
  {
    path: 'suppliers/:id',
    title: 'Supplier Detail — Procurement',
    data: { animation: 'SupplierDetail' },
    loadComponent: () => import('./features/suppliers/supplier-detail.component').then((m) => m.SupplierDetailComponent)
  },
  {
    path: 'products',
    title: 'Products — Procurement',
    data: { animation: 'Products' },
    loadComponent: () => import('./features/products/product-list.component').then((m) => m.ProductListComponent)
  },
  {
    path: 'products/new',
    title: 'New Product — Procurement',
    data: { animation: 'ProductNew' },
    loadComponent: () => import('./features/products/product-form.component').then((m) => m.ProductFormComponent)
  },
  {
    path: 'products/:id/edit',
    title: 'Edit Product — Procurement',
    data: { animation: 'ProductEdit' },
    loadComponent: () => import('./features/products/product-form.component').then((m) => m.ProductFormComponent)
  },
  {
    path: 'products/:id',
    title: 'Product Detail — Procurement',
    data: { animation: 'ProductDetail' },
    loadComponent: () => import('./features/products/product-detail.component').then((m) => m.ProductDetailComponent)
  },
  {
    path: 'requisitions',
    title: 'Requisitions — Procurement',
    data: { animation: 'Requisitions' },
    loadComponent: () => import('./features/requisitions/requisition-list.component').then((m) => m.RequisitionListComponent)
  },
  {
    path: 'requisitions/new',
    title: 'New Requisition — Procurement',
    data: { animation: 'RequisitionNew' },
    loadComponent: () => import('./features/requisitions/requisition-form.component').then((m) => m.RequisitionFormComponent)
  },
  {
    path: 'requisitions/:id/edit',
    title: 'Edit Requisition — Procurement',
    data: { animation: 'RequisitionEdit' },
    loadComponent: () => import('./features/requisitions/requisition-form.component').then((m) => m.RequisitionFormComponent)
  },
  {
    path: 'requisitions/:id/comparison',
    title: 'Quotation Comparison — Procurement',
    data: { animation: 'RequisitionCompare' },
    loadComponent: () => import('./features/quotations/quotation-comparison.component').then((m) => m.QuotationComparisonComponent)
  },
  {
    path: 'requisitions/:id',
    title: 'Requisition Detail — Procurement',
    data: { animation: 'RequisitionDetail' },
    loadComponent: () => import('./features/requisitions/requisition-detail.component').then((m) => m.RequisitionDetailComponent)
  },
  {
    path: 'quotations',
    title: 'Quotations — Procurement',
    data: { animation: 'Quotations' },
    loadComponent: () => import('./features/quotations/quotation-list.component').then((m) => m.QuotationListComponent)
  },
  {
    path: 'quotations/new',
    title: 'New Quotation — Procurement',
    data: { animation: 'QuotationNew' },
    loadComponent: () => import('./features/quotations/quotation-form.component').then((m) => m.QuotationFormComponent)
  },
  {
    path: 'quotations/:id/edit',
    title: 'Edit Quotation — Procurement',
    data: { animation: 'QuotationEdit' },
    loadComponent: () => import('./features/quotations/quotation-form.component').then((m) => m.QuotationFormComponent)
  },
  {
    path: 'purchase-orders',
    title: 'Purchase Orders — Procurement',
    data: { animation: 'PurchaseOrders' },
    loadComponent: () => import('./features/purchase-orders/po-list.component').then((m) => m.PoListComponent)
  },
  {
    path: 'purchase-orders/new',
    title: 'New Purchase Order — Procurement',
    data: { animation: 'PoNew' },
    loadComponent: () => import('./features/purchase-orders/po-form.component').then((m) => m.PoFormComponent)
  },
  {
    path: 'purchase-orders/:id',
    title: 'Purchase Order Detail — Procurement',
    data: { animation: 'PoDetail' },
    loadComponent: () => import('./features/purchase-orders/po-detail.component').then((m) => m.PoDetailComponent)
  },
  {
    path: 'style-guide',
    title: 'Design System — Procurement',
    data: { animation: 'StyleGuide' },
    loadComponent: () => import('./features/style-guide/style-guide.component').then((m) => m.StyleGuideComponent)
  },
  {
    path: '**',
    title: 'Page Not Found — Procurement',
    data: { animation: 'NotFound' },
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent)
  }
];
