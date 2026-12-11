using System.ComponentModel.DataAnnotations;

namespace AngularSquadBackend.Dtos;

public sealed record MasterKategoriRequest(
    [Required, StringLength(100, MinimumLength = 1)] string NamaKategori);

public sealed record MasterKategoriResponse(int Id, string NamaKategori);

public sealed record MasterProdukRequest(
    [Range(1, int.MaxValue)] int KategoriId,
    [Required, StringLength(150, MinimumLength = 1)] string NamaProduk,
    [Range(typeof(decimal), "0", "9999999999999999.99")] decimal HargaSatuan,
    [Range(0, int.MaxValue)] int Stok);

public sealed record MasterProdukResponse(
    int Id,
    int KategoriId,
    string NamaKategori,
    string NamaProduk,
    decimal HargaSatuan,
    int Stok);

public sealed record TransaksiPenjualanRequest(
    DateTime TanggalTransaksi,
    [Required, StringLength(150, MinimumLength = 1)] string NamaPelanggan,
    [Range(1, int.MaxValue)] int KategoriId,
    [Range(1, int.MaxValue)] int ProdukId,
    [Range(typeof(decimal), "0", "9999999999999999.99")] decimal HargaSatuan,
    [Range(1, int.MaxValue)] int Qty);

public sealed record TransaksiPenjualanResponse(
    int Id,
    string KodeTransaksi,
    DateTime TanggalTransaksi,
    string NamaPelanggan,
    int KategoriId,
    string NamaKategori,
    int ProdukId,
    string NamaProduk,
    decimal HargaSatuan,
    int Qty,
    decimal Subtotal,
    decimal Ppn,
    decimal TotalHarga);