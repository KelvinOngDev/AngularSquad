import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api-config';
import { Kategori, KategoriWrite, Produk, ProdukWrite } from './sales.models';

@Injectable({ providedIn: 'root' })
export class MasterDataService {
  private readonly http = inject(HttpClient);
  private readonly kategoriUrl = `${API_BASE_URL}/kategori`;
  private readonly produkUrl = `${API_BASE_URL}/produk`;

  getKategori(): Observable<Kategori[]> {
    return this.http.get<Kategori[]>(this.kategoriUrl);
  }

  getKategoriById(id: number): Observable<Kategori> {
    return this.http.get<Kategori>(`${this.kategoriUrl}/${id}`);
  }

  createKategori(kategori: KategoriWrite): Observable<Kategori> {
    return this.http.post<Kategori>(this.kategoriUrl, kategori);
  }

  updateKategori(id: number, kategori: KategoriWrite): Observable<void> {
    return this.http.put<void>(`${this.kategoriUrl}/${id}`, kategori);
  }

  deleteKategori(id: number): Observable<void> {
    return this.http.delete<void>(`${this.kategoriUrl}/${id}`);
  }

  getProduk(): Observable<Produk[]> {
    return this.http.get<Produk[]>(this.produkUrl);
  }

  getProdukById(id: number): Observable<Produk> {
    return this.http.get<Produk>(`${this.produkUrl}/${id}`);
  }

  getProdukByKategori(kategoriId: number): Observable<Produk[]> {
    return this.http.get<Produk[]>(`${this.produkUrl}/by-kategori/${kategoriId}`);
  }

  createProduk(produk: ProdukWrite): Observable<Produk> {
    return this.http.post<Produk>(this.produkUrl, produk);
  }

  updateProduk(id: number, produk: ProdukWrite): Observable<void> {
    return this.http.put<void>(`${this.produkUrl}/${id}`, produk);
  }

  deleteProduk(id: number): Observable<void> {
    return this.http.delete<void>(`${this.produkUrl}/${id}`);
  }
}