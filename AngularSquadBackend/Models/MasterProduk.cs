using System.ComponentModel.DataAnnotations;

namespace AngularSquadBackend.Models;

public class MasterProduk
{
    public int Id { get; set; }

    public int KategoriId { get; set; }

    [Required, MaxLength(150)]
    public required string NamaProduk { get; set; }

    public decimal HargaSatuan { get; set; }

    public int Stok { get; set; }

    public MasterKategori Kategori { get; set; } = null!;

    public ICollection<TransaksiPenjualan> TransaksiPenjualans { get; set; } = [];
}