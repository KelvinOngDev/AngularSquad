import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Kategori, Produk, TransaksiPenjualan, TransaksiPenjualanWrite } from '../services/sales.models';
import { MasterDataService } from '../services/master-data.service';
import { TransaksiService } from '../services/transaksi.service';

interface TransactionForm {
  namaPelanggan: string;
  tanggalTransaksi: string;
  kategoriId: number | null;
  produkId: number | null;
  hargaSatuan: number;
  qty: number;
}

type SortField = 'kodeTransaksi' | 'tanggalTransaksi' | 'namaPelanggan' | 'qty' | 'totalHarga';
type SortDirection = 'asc' | 'desc';

const EMPTY_FORM = (): TransactionForm => ({
  namaPelanggan: '',
  tanggalTransaksi: toLocalDateTimeInput(new Date()),
  kategoriId: null,
  produkId: null,
  hargaSatuan: 0,
  qty: 1,
});

function toLocalDateTimeInput(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

@Component({
  selector: 'app-transaksi-penjualan',
  imports: [DatePipe, FormsModule, RouterLink],
  templateUrl: './transaksi-penjualan.html',
  styleUrl: './transaksi-penjualan.css',
})
export class TransaksiPenjualanComponent implements OnInit {
  private readonly masterData = inject(MasterDataService);
  private readonly transaksiService = inject(TransaksiService);
  private productRequestSequence = 0;

  protected readonly kategoriList = signal<Kategori[]>([]);
  protected readonly productOptions = signal<Produk[]>([]);
  protected readonly transactions = signal<TransaksiPenjualan[]>([]);
  protected readonly selectedIds = signal<number[]>([]);
  protected readonly form = signal<TransactionForm>(EMPTY_FORM());
  protected readonly editingId = signal<number | null>(null);
  protected readonly searchTerm = signal('');
  protected readonly kategoriFilter = signal<number | null>(null);
  protected readonly page = signal(1);
  protected readonly pageSize = signal(10);
  protected readonly sortField = signal<SortField>('tanggalTransaksi');
  protected readonly sortDirection = signal<SortDirection>('desc');
  protected readonly isLoading = signal(true);
  protected readonly isLoadingProducts = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isDeleting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  protected readonly subtotal = computed(() =>
    Number((this.form().hargaSatuan * this.form().qty).toFixed(2)),
  );
  protected readonly ppn = computed(() =>
    Math.round((this.subtotal() * 0.025 + Number.EPSILON) * 100) / 100,
  );
  protected readonly totalHarga = computed(() =>
    Number((this.subtotal() + this.ppn()).toFixed(2)),
  );
  protected readonly filteredTransactions = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const kategoriId = this.kategoriFilter();
    const filtered = this.transactions().filter((transaction) =>
      (kategoriId === null || transaction.kategoriId === kategoriId)
      && (!query || [
        transaction.kodeTransaksi,
        transaction.namaPelanggan,
        transaction.namaKategori,
        transaction.namaProduk,
      ].some((value) => value.toLocaleLowerCase().includes(query))),
    );
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const field = this.sortField();

    return filtered.sort((left, right) => {
      let comparison: number;
      if (field === 'tanggalTransaksi') {
        comparison = Date.parse(left.tanggalTransaksi) - Date.parse(right.tanggalTransaksi);
      } else if (field === 'qty' || field === 'totalHarga') {
        comparison = left[field] - right[field];
      } else {
        comparison = left[field].localeCompare(right[field], 'id', { numeric: true, sensitivity: 'base' });
      }
      return comparison * direction;
    });
  });
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredTransactions().length / this.pageSize())),
  );
  protected readonly pagedTransactions = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.filteredTransactions().slice(start, start + this.pageSize());
  });
  protected readonly allFilteredSelected = computed(() => {
    const rows = this.filteredTransactions();
    const selected = new Set(this.selectedIds());
    return rows.length > 0 && rows.every((transaction) => selected.has(transaction.id));
  });
  protected readonly someFilteredSelected = computed(() => {
    const rows = this.filteredTransactions();
    const selected = new Set(this.selectedIds());
    const selectedCount = rows.filter((transaction) => selected.has(transaction.id)).length;
    return selectedCount > 0 && selectedCount < rows.length;
  });

  ngOnInit(): void {
    this.loadInitialData();
  }

  protected loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      kategori: this.masterData.getKategori(),
      transactions: this.transaksiService.getAll(),
    }).subscribe({
      next: ({ kategori, transactions }) => {
        this.kategoriList.set(kategori);
        this.setTransactions(transactions);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.describeError(error, 'Gagal memuat data transaksi.'));
        this.isLoading.set(false);
      },
    });
  }

  protected onCategoryChanged(value: number | null): void {
    const kategoriId = value === null ? null : Number(value);
    this.form.update((current) => ({
      ...current,
      kategoriId,
      produkId: null,
      hargaSatuan: 0,
    }));
    this.productOptions.set([]);
    this.productRequestSequence += 1;
    this.errorMessage.set(null);

    if (kategoriId !== null) {
      this.loadProductsForKategori(kategoriId);
    }
  }

  protected onProdukChanged(value: number | null): void {
    const produkId = value === null ? null : Number(value);
    const produk = this.productOptions().find((item) => item.id === produkId);
    this.form.update((current) => ({
      ...current,
      produkId,
      hargaSatuan: produk?.hargaSatuan ?? 0,
    }));
  }

  protected setCustomer(value: string): void {
    this.form.update((current) => ({ ...current, namaPelanggan: value }));
  }

  protected setDate(value: string): void {
    this.form.update((current) => ({ ...current, tanggalTransaksi: value }));
  }

  protected setQty(value: number): void {
    this.form.update((current) => ({ ...current, qty: Number(value) || 0 }));
  }

  protected saveTransaction(): void {
    const current = this.form();
    if (this.isSaving() || !this.isFormValid(current)) {
      this.errorMessage.set('Lengkapi semua data transaksi dengan nilai yang valid.');
      return;
    }

    const request: TransaksiPenjualanWrite = {
      tanggalTransaksi: current.tanggalTransaksi,
      namaPelanggan: current.namaPelanggan.trim(),
      kategoriId: current.kategoriId!,
      produkId: current.produkId!,
      hargaSatuan: current.hargaSatuan,
      qty: current.qty,
    };
    const editingId = this.editingId();
    this.clearMessages();
    this.isSaving.set(true);

    if (editingId === null) {
      this.transaksiService.create(request).subscribe({
        next: (transaction) => {
          this.transactions.update((items) => [transaction, ...items]);
          this.resetForm();
          this.finishSave('Transaksi berhasil dibuat.');
        },
        error: (error: unknown) => this.failSave(error, 'Gagal membuat transaksi.'),
      });
      return;
    }

    this.transaksiService.update(editingId, request).subscribe({
      next: () => {
        this.resetForm();
        this.refreshTransactions();
        this.finishSave('Transaksi berhasil diperbarui.');
      },
      error: (error: unknown) => this.failSave(error, 'Gagal memperbarui transaksi.'),
    });
  }

  protected editTransaction(transaction: TransaksiPenjualan): void {
    this.editingId.set(transaction.id);
    this.form.set({
      namaPelanggan: transaction.namaPelanggan,
      tanggalTransaksi: toLocalDateTimeInput(new Date(transaction.tanggalTransaksi)),
      kategoriId: transaction.kategoriId,
      produkId: transaction.produkId,
      hargaSatuan: transaction.hargaSatuan,
      qty: transaction.qty,
    });
    this.productOptions.set([]);
    this.clearMessages();
    this.loadProductsForKategori(transaction.kategoriId, transaction.produkId);
  }

  protected deleteTransaction(transaction: TransaksiPenjualan): void {
    if (!window.confirm(`Hapus transaksi ${transaction.kodeTransaksi}?`)) {
      return;
    }

    this.clearMessages();
    this.isDeleting.set(true);
    this.transaksiService.delete(transaction.id).subscribe({
      next: () => {
        this.transactions.update((items) => items.filter((item) => item.id !== transaction.id));
        this.selectedIds.update((ids) => ids.filter((id) => id !== transaction.id));
        if (this.editingId() === transaction.id) {
          this.resetForm();
        }
        this.successMessage.set('Transaksi berhasil dihapus.');
        this.isDeleting.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.describeError(error, 'Gagal menghapus transaksi.'));
        this.isDeleting.set(false);
      },
    });
  }

  protected toggleSelectAll(checked: boolean): void {
    const visibleIds = this.filteredTransactions().map((transaction) => transaction.id);
    this.selectedIds.update((current) => {
      const selected = new Set(current);
      for (const id of visibleIds) {
        if (checked) {
          selected.add(id);
        } else {
          selected.delete(id);
        }
      }
      return [...selected];
    });
  }

  protected toggleSelection(id: number, checked: boolean): void {
    this.selectedIds.update((current) => {
      const selected = new Set(current);
      if (checked) {
        selected.add(id);
      } else {
        selected.delete(id);
      }
      return [...selected];
    });
  }

  protected onSelectAllChange(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.toggleSelectAll(event.target.checked);
    }
  }

  protected onRowSelectionChange(id: number, event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.toggleSelection(id, event.target.checked);
    }
  }

  protected bulkDelete(): void {
    const ids = [...this.selectedIds()];
    if (ids.length === 0 || this.isDeleting()) {
      return;
    }
    if (!window.confirm(`Hapus ${ids.length} transaksi terpilih?`)) {
      return;
    }

    this.clearMessages();
    this.isDeleting.set(true);
    this.transaksiService.bulkDelete(ids).subscribe({
      next: (result) => {
        const deletedIds = new Set(ids);
        this.transactions.update((items) => items.filter((item) => !deletedIds.has(item.id)));
        this.selectedIds.set([]);
        if (this.editingId() !== null && deletedIds.has(this.editingId()!)) {
          this.resetForm();
        }
        this.successMessage.set(`${result.deletedCount} transaksi berhasil dihapus.`);
        this.isDeleting.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.describeError(error, 'Gagal menghapus transaksi terpilih.'));
        this.isDeleting.set(false);
      },
    });
  }

  protected setSearch(value: string): void {
    this.searchTerm.set(value);
    this.page.set(1);
  }

  protected setKategoriFilter(value: number | null): void {
    this.kategoriFilter.set(value);
    this.page.set(1);
  }

  protected setPageSize(value: number): void {
    this.pageSize.set(Number(value));
    this.page.set(1);
  }

  protected sortBy(field: SortField): void {
    if (this.sortField() === field) {
      this.sortDirection.update((direction) => direction === 'asc' ? 'desc' : 'asc');
      this.page.set(1);
      return;
    }

    this.sortField.set(field);
    this.sortDirection.set('asc');
    this.page.set(1);
  }

  protected sortIcon(field: SortField): string {
    if (this.sortField() !== field) {
      return 'fas fa-sort text-muted';
    }
    return this.sortDirection() === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down';
  }

  protected cancelEdit(): void {
    this.resetForm();
    this.clearMessages();
  }

  protected formatCurrency(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 2,
    }).format(amount);
  }

  private loadProductsForKategori(kategoriId: number, selectedProdukId?: number): void {
    const requestSequence = ++this.productRequestSequence;
    this.isLoadingProducts.set(true);
    this.masterData.getProdukByKategori(kategoriId).subscribe({
      next: (products) => {
        if (requestSequence !== this.productRequestSequence) {
          return;
        }
        this.productOptions.set(products);
        this.isLoadingProducts.set(false);
        if (selectedProdukId !== undefined) {
          const selectedProduct = products.find((product) => product.id === selectedProdukId);
          this.form.update((current) => ({
            ...current,
            produkId: selectedProduct?.id ?? null,
            hargaSatuan: selectedProduct?.hargaSatuan ?? 0,
          }));
        }
      },
      error: (error: unknown) => {
        if (requestSequence !== this.productRequestSequence) {
          return;
        }
        this.productOptions.set([]);
        this.form.update((current) => ({ ...current, produkId: null, hargaSatuan: 0 }));
        this.isLoadingProducts.set(false);
        this.errorMessage.set(this.describeError(error, 'Gagal memuat produk untuk kategori ini.'));
      },
    });
  }

  private refreshTransactions(): void {
    this.transaksiService.getAll().subscribe({
      next: (transactions) => this.setTransactions(transactions),
      error: (error: unknown) => {
        this.errorMessage.set(this.describeError(error, 'Transaksi diperbarui, tetapi daftar gagal dimuat ulang.'));
      },
    });
  }

  private setTransactions(transactions: TransaksiPenjualan[]): void {
    this.page.set(1);
    this.transactions.set(transactions);
    const availableIds = new Set(transactions.map((transaction) => transaction.id));
    this.selectedIds.update((ids) => ids.filter((id) => availableIds.has(id)));
  }

  private isFormValid(form: TransactionForm): boolean {
    return form.namaPelanggan.trim().length > 0
      && form.tanggalTransaksi.length > 0
      && form.kategoriId !== null
      && form.produkId !== null
      && form.hargaSatuan >= 0
      && Number.isInteger(form.qty)
      && form.qty > 0;
  }

  private resetForm(): void {
    this.productRequestSequence += 1;
    this.editingId.set(null);
    this.form.set(EMPTY_FORM());
    this.productOptions.set([]);
    this.isLoadingProducts.set(false);
  }

  private clearMessages(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  private finishSave(message: string): void {
    this.successMessage.set(message);
    this.isSaving.set(false);
  }

  private failSave(error: unknown, fallback: string): void {
    this.errorMessage.set(this.describeError(error, fallback));
    this.isSaving.set(false);
  }

  private describeError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }
      if (error.error && typeof error.error === 'object') {
        const body = error.error as { message?: unknown; title?: unknown };
        if (typeof body.message === 'string') {
          return body.message;
        }
        if (typeof body.title === 'string') {
          return body.title;
        }
      }
      if (error.status === 0) {
        return 'API tidak dapat dihubungi. Periksa koneksi backend dan sertifikat HTTPS.';
      }
    }
    return fallback;
  }
}