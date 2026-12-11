using System.ComponentModel.DataAnnotations;

namespace AngularSquadBackend.Models;

public class TransaksiPenjualan
{
    public int Id { get; set; }

    [Required, MaxLength(17)]
    public required string KodeTransaksi { get; set; }

    public DateTime TanggalTransaksi { get; set; }

    [Required, MaxLength(150)]
    public required string NamaPelanggan { get; set; }

    public int KategoriId { get; set; }

    public int ProdukId { get; set; }

    public decimal HargaSatuan { get; set; }

    public int Qty { get; set; }

    public decimal Subtotal { get; set; }

    public decimal Ppn { get; set; }

    public decimal TotalHarga { get; set; }

    public MasterKategori Kategori { get; set; } = null!;

    public MasterProduk Produk { get; set; } = null!;
}