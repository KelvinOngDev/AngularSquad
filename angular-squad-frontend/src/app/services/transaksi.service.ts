import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api-config';
import { TransaksiPenjualan, TransaksiPenjualanWrite } from './sales.models';

export interface BulkDeleteResponse {
  deletedCount: number;
}

@Injectable({ providedIn: 'root' })
export class TransaksiService {
  private readonly http = inject(HttpClient);
  private readonly transaksiUrl = `${API_BASE_URL}/transaksi`;

  getAll(): Observable<TransaksiPenjualan[]> {
    return this.http.get<TransaksiPenjualan[]>(this.transaksiUrl);
  }

  create(transaksi: TransaksiPenjualanWrite): Observable<TransaksiPenjualan> {
    return this.http.post<TransaksiPenjualan>(this.transaksiUrl, transaksi);
  }

  update(id: number, transaksi: TransaksiPenjualanWrite): Observable<void> {
    return this.http.put<void>(`${this.transaksiUrl}/${id}`, transaksi);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.transaksiUrl}/${id}`);
  }

  bulkDelete(ids: number[]): Observable<BulkDeleteResponse> {
    return this.http.post<BulkDeleteResponse>(`${this.transaksiUrl}/bulk-delete`, ids);
  }
}