using System.ComponentModel.DataAnnotations;

namespace AngularSquadBackend.Models;

public class MasterKategori
{
    public int Id { get; set; }

    [Required, MaxLength(100)]
    public required string NamaKategori { get; set; }

    public ICollection<MasterProduk> Produks { get; set; } = [];
}