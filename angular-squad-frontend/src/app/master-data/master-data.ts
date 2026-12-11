import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Kategori, KategoriWrite, Produk, ProdukWrite } from '../services/sales.models';
import { MasterDataService } from '../services/master-data.service';

interface ProdukForm {
  kategoriId: number | null;
  namaProduk: string;
  hargaSatuan: number;
  stok: number;
}

type KategoriSortField = 'id' | 'namaKategori';
type ProdukSortField = 'id' | 'namaKategori' | 'namaProduk' | 'hargaSatuan' | 'stok';
type SortDirection = 'asc' | 'desc';

const EMPTY_PRODUK_FORM: ProdukForm = {
  kategoriId: null,
  namaProduk: '',
  hargaSatuan: 0,
  stok: 0,
};

@Component({
  selector: 'app-master-data',
  imports: [FormsModule, CurrencyPipe, RouterLink],
  templateUrl: './master-data.html',
  styleUrl: './master-data.css',
})
export class MasterDataComponent implements OnInit {
  private readonly masterData = inject(MasterDataService);

  protected readonly activeTab = signal<'kategori' | 'produk'>('kategori');
  protected readonly kategoriList = signal<Kategori[]>([]);
  protected readonly produkList = signal<Produk[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly isSaving = signal(false);
  protected readonly deletingKategoriId = signal<number | null>(null);
  protected readonly deletingProdukId = signal<number | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly kategoriNama = signal('');
  protected readonly editingKategoriId = signal<number | null>(null);
  protected readonly produkForm = signal<ProdukForm>({ ...EMPTY_PRODUK_FORM });
  protected readonly editingProdukId = signal<number | null>(null);

  protected readonly kategoriSearch = signal('');
  protected readonly kategoriSortField = signal<KategoriSortField>('id');
  protected readonly kategoriSortDirection = signal<SortDirection>('asc');
  protected readonly kategoriPage = signal(1);
  protected readonly kategoriPageSize = signal(10);

  protected readonly produkSearch = signal('');
  protected readonly produkCategoryFilter = signal<number | null>(null);
  protected readonly produkSortField = signal<ProdukSortField>('id');
  protected readonly produkSortDirection = signal<SortDirection>('asc');
  protected readonly produkPage = signal(1);
  protected readonly produkPageSize = signal(10);

  protected readonly filteredSortedKategori = computed(() => this.applyKategoriView());
  protected readonly kategoriPageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredSortedKategori().length / this.kategoriPageSize())),
  );
  protected readonly pagedKategori = computed(() => {
    const start = (this.kategoriPage() - 1) * this.kategoriPageSize();
    return this.filteredSortedKategori().slice(start, start + this.kategoriPageSize());
  });

  protected readonly filteredSortedProduk = computed(() => this.applyProdukView());
  protected readonly produkPageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredSortedProduk().length / this.produkPageSize())),
  );
  protected readonly pagedProduk = computed(() => {
    const start = (this.produkPage() - 1) * this.produkPageSize();
    return this.filteredSortedProduk().slice(start, start + this.produkPageSize());
  });

  ngOnInit(): void {
    this.loadData();
  }

  protected loadData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      kategori: this.masterData.getKategori(),
      produk: this.masterData.getProduk(),
    }).subscribe({
      next: ({ kategori, produk }) => {
        this.kategoriList.set(kategori);
        this.produkList.set(produk);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.describeError(error, 'Gagal memuat master data.'));
        this.isLoading.set(false);
      },
    });
  }

  protected saveKategori(): void {
    const namaKategori = this.kategoriNama().trim();
    if (!namaKategori || this.isSaving()) {
      return;
    }

    const request: KategoriWrite = { namaKategori };
    const editingId = this.editingKategoriId();
    this.beginSave();

    if (editingId === null) {
      this.masterData.createKategori(request).subscribe({
        next: (kategori) => {
          this.kategoriList.update((items) => [...items, kategori].sort((a, b) => a.id - b.id));
          this.resetKategoriForm();
          this.finishSave('Kategori berhasil ditambahkan.');
        },
        error: (error: unknown) => this.failSave(error, 'Gagal menambahkan kategori.'),
      });
      return;
    }

    this.masterData.updateKategori(editingId, request).subscribe({
      next: () => {
        this.kategoriList.update((items) => items.map((item) =>
          item.id === editingId ? { ...item, namaKategori } : item,
        ));
        this.produkList.update((items) => items.map((item) =>
          item.kategoriId === editingId ? { ...item, namaKategori } : item,
        ));
        this.resetKategoriForm();
        this.finishSave('Kategori berhasil diperbarui.');
      },
      error: (error: unknown) => this.failSave(error, 'Gagal memperbarui kategori.'),
    });
  }

  protected editKategori(kategori: Kategori): void {
    this.editingKategoriId.set(kategori.id);
    this.kategoriNama.set(kategori.namaKategori);
    this.clearMessages();
  }

  protected deleteKategori(kategori: Kategori): void {
    if (!window.confirm(`Hapus kategori "${kategori.namaKategori}"?`)) {
      return;
    }

    this.clearMessages();
    this.deletingKategoriId.set(kategori.id);
    this.masterData.deleteKategori(kategori.id).subscribe({
      next: () => {
        this.kategoriList.update((items) => items.filter((item) => item.id !== kategori.id));
        if (this.editingKategoriId() === kategori.id) {
          this.resetKategoriForm();
        }
        this.successMessage.set('Kategori berhasil dihapus.');
        this.deletingKategoriId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.describeError(error, 'Gagal menghapus kategori.'));
        this.deletingKategoriId.set(null);
      },
    });
  }

  protected resetKategoriForm(): void {
    this.kategoriNama.set('');
    this.editingKategoriId.set(null);
  }

  protected saveProduk(): void {
    const form = this.produkForm();
    const namaProduk = form.namaProduk.trim();
    if (!form.kategoriId || !namaProduk || form.hargaSatuan < 0 || form.stok < 0 || this.isSaving()) {
      return;
    }

    const request: ProdukWrite = {
      kategoriId: form.kategoriId,
      namaProduk,
      hargaSatuan: Number(form.hargaSatuan),
      stok: Number(form.stok),
    };
    const editingId = this.editingProdukId();
    const namaKategori = this.kategoriList().find((kategori) => kategori.id === request.kategoriId)?.namaKategori ?? '';
    this.beginSave();

    if (editingId === null) {
      this.masterData.createProduk(request).subscribe({
        next: (produk) => {
          this.produkList.update((items) => [...items, produk].sort((a, b) => a.id - b.id));
          this.resetProdukForm();
          this.finishSave('Produk berhasil ditambahkan.');
        },
        error: (error: unknown) => this.failSave(error, 'Gagal menambahkan produk.'),
      });
      return;
    }

    this.masterData.updateProduk(editingId, request).subscribe({
      next: () => {
        const updatedProduk: Produk = {
          id: editingId,
          ...request,
          namaKategori,
        };
        this.produkList.update((items) => items.map((item) =>
          item.id === editingId ? updatedProduk : item,
        ));
        this.resetProdukForm();
        this.finishSave('Produk berhasil diperbarui.');
      },
      error: (error: unknown) => this.failSave(error, 'Gagal memperbarui produk.'),
    });
  }

  protected editProduk(produk: Produk): void {
    this.editingProdukId.set(produk.id);
    this.produkForm.set({
      kategoriId: produk.kategoriId,
      namaProduk: produk.namaProduk,
      hargaSatuan: produk.hargaSatuan,
      stok: produk.stok,
    });
    this.clearMessages();
  }

  protected deleteProduk(produk: Produk): void {
    if (!window.confirm(`Hapus produk "${produk.namaProduk}"?`)) {
      return;
    }

    this.clearMessages();
    this.deletingProdukId.set(produk.id);
    this.masterData.deleteProduk(produk.id).subscribe({
      next: () => {
        this.produkList.update((items) => items.filter((item) => item.id !== produk.id));
        if (this.editingProdukId() === produk.id) {
          this.resetProdukForm();
        }
        this.successMessage.set('Produk berhasil dihapus.');
        this.deletingProdukId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.describeError(error, 'Gagal menghapus produk.'));
        this.deletingProdukId.set(null);
      },
    });
  }

  protected resetProdukForm(): void {
    this.produkForm.set({ ...EMPTY_PRODUK_FORM });
    this.editingProdukId.set(null);
  }

  protected setKategoriSearch(value: string): void {
    this.kategoriSearch.set(value);
    this.kategoriPage.set(1);
  }

  protected sortKategori(field: KategoriSortField): void {
    if (this.kategoriSortField() === field) {
      this.kategoriSortDirection.update((direction) => direction === 'asc' ? 'desc' : 'asc');
    } else {
      this.kategoriSortField.set(field);
      this.kategoriSortDirection.set('asc');
    }
    this.kategoriPage.set(1);
  }

  protected kategoriSortIcon(field: KategoriSortField): string {
    if (this.kategoriSortField() !== field) return 'fas fa-sort text-muted';
    return this.kategoriSortDirection() === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down';
  }

  protected setKategoriPageSize(value: number): void {
    this.kategoriPageSize.set(Number(value));
    this.kategoriPage.set(1);
  }

  protected setProdukSearch(value: string): void {
    this.produkSearch.set(value);
    this.produkPage.set(1);
  }

  protected setProdukCategoryFilter(value: number | null): void {
    this.produkCategoryFilter.set(value);
    this.produkPage.set(1);
  }

  protected sortProduk(field: ProdukSortField): void {
    if (this.produkSortField() === field) {
      this.produkSortDirection.update((direction) => direction === 'asc' ? 'desc' : 'asc');
    } else {
      this.produkSortField.set(field);
      this.produkSortDirection.set('asc');
    }
    this.produkPage.set(1);
  }

  protected produkSortIcon(field: ProdukSortField): string {
    if (this.produkSortField() !== field) return 'fas fa-sort text-muted';
    return this.produkSortDirection() === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down';
  }

  protected setProdukPageSize(value: number): void {
    this.produkPageSize.set(Number(value));
    this.produkPage.set(1);
  }

  protected setProdukField(field: keyof ProdukForm, value: string | number | null): void {
    this.produkForm.update((form) => ({
      ...form,
      [field]: field === 'namaProduk' ? String(value ?? '') : value === null ? null : Number(value),
    }));
  }

  private applyKategoriView(): Kategori[] {
    const query = this.kategoriSearch().trim().toLocaleLowerCase();
    const direction = this.kategoriSortDirection() === 'asc' ? 1 : -1;
    const field = this.kategoriSortField();

    return this.kategoriList()
      .filter((item) => !query || item.namaKategori.toLocaleLowerCase().includes(query) || String(item.id).includes(query))
      .sort((left, right) => {
        const comparison = field === 'id'
          ? left.id - right.id
          : left.namaKategori.localeCompare(right.namaKategori, 'id', { numeric: true, sensitivity: 'base' });
        return comparison * direction;
      });
  }

  private applyProdukView(): Produk[] {
    const query = this.produkSearch().trim().toLocaleLowerCase();
    const categoryId = this.produkCategoryFilter();
    const direction = this.produkSortDirection() === 'asc' ? 1 : -1;
    const field = this.produkSortField();

    return this.produkList()
      .filter((item) =>
        (categoryId === null || item.kategoriId === categoryId)
        && (!query || [item.namaKategori, item.namaProduk, String(item.id)]
          .some((value) => value.toLocaleLowerCase().includes(query))),
      )
      .sort((left, right) => {
        let comparison: number;
        if (field === 'id' || field === 'hargaSatuan' || field === 'stok') {
          comparison = left[field] - right[field];
        } else {
          comparison = left[field].localeCompare(right[field], 'id', { numeric: true, sensitivity: 'base' });
        }
        return comparison * direction;
      });
  }

  private beginSave(): void {
    this.clearMessages();
    this.isSaving.set(true);
  }

  private finishSave(message: string): void {
    this.successMessage.set(message);
    this.isSaving.set(false);
  }

  private failSave(error: unknown, fallback: string): void {
    this.errorMessage.set(this.describeError(error, fallback));
    this.isSaving.set(false);
  }

  private clearMessages(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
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