export interface Kategori {
  id: number;
  namaKategori: string;
}

export interface KategoriWrite {
  namaKategori: string;
}

export interface Produk {
  id: number;
  kategoriId: number;
  namaKategori: string;
  namaProduk: string;
  hargaSatuan: number;
  stok: number;
}

export interface ProdukWrite {
  kategoriId: number;
  namaProduk: string;
  hargaSatuan: number;
  stok: number;
}

export interface TransaksiPenjualan {
  id: number;
  kodeTransaksi: string;
  tanggalTransaksi: string;
  namaPelanggan: string;
  kategoriId: number;
  namaKategori: string;
  produkId: number;
  namaProduk: string;
  hargaSatuan: number;
  qty: number;
  subtotal: number;
  ppn: number;
  totalHarga: number;
}

export interface TransaksiPenjualanWrite {
  tanggalTransaksi: string;
  namaPelanggan: string;
  kategoriId: number;
  produkId: number;
  hargaSatuan: number;
  qty: number;
}