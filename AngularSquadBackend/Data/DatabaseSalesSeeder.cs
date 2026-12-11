using AngularSquadBackend.Models;
using Microsoft.EntityFrameworkCore;

namespace AngularSquadBackend.Data;

public static class DatabaseSalesSeeder
{
    public static async Task InitializeAsync(
        AppDbContext dbContext,
        CancellationToken cancellationToken = default)
    {
        await dbContext.Database.ExecuteSqlRawAsync(
            """
            CREATE TABLE IF NOT EXISTS `MasterKategori` (
                `Id` int NOT NULL AUTO_INCREMENT,
                `NamaKategori` varchar(100) NOT NULL,
                PRIMARY KEY (`Id`)
            ) ENGINE=InnoDB;
            """,
            cancellationToken);

        await dbContext.Database.ExecuteSqlRawAsync(
            """
            CREATE TABLE IF NOT EXISTS `MasterProduk` (
                `Id` int NOT NULL AUTO_INCREMENT,
                `KategoriId` int NOT NULL,
                `NamaProduk` varchar(150) NOT NULL,
                `HargaSatuan` decimal(18,2) NOT NULL,
                `Stok` int NOT NULL,
                PRIMARY KEY (`Id`),
                KEY `IX_MasterProduk_KategoriId` (`KategoriId`),
                CONSTRAINT `FK_MasterProduk_MasterKategori_KategoriId`
                    FOREIGN KEY (`KategoriId`) REFERENCES `MasterKategori` (`Id`) ON DELETE RESTRICT
            ) ENGINE=InnoDB;
            """,
            cancellationToken);

        await dbContext.Database.ExecuteSqlRawAsync(
            """
            CREATE TABLE IF NOT EXISTS `TransaksiPenjualan` (
                `Id` int NOT NULL AUTO_INCREMENT,
                `KodeTransaksi` varchar(17) NOT NULL,
                `TanggalTransaksi` datetime NOT NULL,
                `NamaPelanggan` varchar(150) NOT NULL,
                `KategoriId` int NOT NULL,
                `ProdukId` int NOT NULL,
                `HargaSatuan` decimal(18,2) NOT NULL,
                `Qty` int NOT NULL,
                `Subtotal` decimal(18,2) NOT NULL,
                `Ppn` decimal(18,2) NOT NULL,
                `TotalHarga` decimal(18,2) NOT NULL,
                PRIMARY KEY (`Id`),
                UNIQUE KEY `IX_TransaksiPenjualan_KodeTransaksi` (`KodeTransaksi`),
                KEY `IX_TransaksiPenjualan_KategoriId` (`KategoriId`),
                KEY `IX_TransaksiPenjualan_ProdukId` (`ProdukId`),
                CONSTRAINT `FK_TransaksiPenjualan_MasterKategori_KategoriId`
                    FOREIGN KEY (`KategoriId`) REFERENCES `MasterKategori` (`Id`) ON DELETE RESTRICT,
                CONSTRAINT `FK_TransaksiPenjualan_MasterProduk_ProdukId`
                    FOREIGN KEY (`ProdukId`) REFERENCES `MasterProduk` (`Id`) ON DELETE RESTRICT
            ) ENGINE=InnoDB;
            """,
            cancellationToken);

        var sampleCategoryNames = new[]
        {
            "Elektronik",
            "Aksesoris Komputer",
            "Perlengkapan Kantor",
        };
        var existingCategoryNames = await dbContext.MasterKategoris
            .Select(kategori => kategori.NamaKategori)
            .ToListAsync(cancellationToken);
        foreach (var categoryName in sampleCategoryNames.Except(existingCategoryNames))
        {
            dbContext.MasterKategoris.Add(new MasterKategori { NamaKategori = categoryName });
        }

        if (dbContext.ChangeTracker.HasChanges())
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        if (!await dbContext.MasterProduks.AnyAsync(cancellationToken))
        {
            var kategoriByName = (await dbContext.MasterKategoris.ToListAsync(cancellationToken))
                .GroupBy(kategori => kategori.NamaKategori)
                .ToDictionary(group => group.Key, group => group.OrderBy(kategori => kategori.Id).First());

            dbContext.MasterProduks.AddRange(
                new MasterProduk { KategoriId = kategoriByName["Elektronik"].Id, NamaProduk = "Monitor 24 inci", HargaSatuan = 2450000m, Stok = 12 },
                new MasterProduk { KategoriId = kategoriByName["Elektronik"].Id, NamaProduk = "Webcam HD", HargaSatuan = 625000m, Stok = 18 },
                new MasterProduk { KategoriId = kategoriByName["Elektronik"].Id, NamaProduk = "Speaker USB", HargaSatuan = 350000m, Stok = 20 },
                new MasterProduk { KategoriId = kategoriByName["Aksesoris Komputer"].Id, NamaProduk = "Keyboard mekanik", HargaSatuan = 875000m, Stok = 15 },
                new MasterProduk { KategoriId = kategoriByName["Aksesoris Komputer"].Id, NamaProduk = "Mouse nirkabel", HargaSatuan = 325000m, Stok = 30 },
                new MasterProduk { KategoriId = kategoriByName["Aksesoris Komputer"].Id, NamaProduk = "USB hub 4-port", HargaSatuan = 185000m, Stok = 25 },
                new MasterProduk { KategoriId = kategoriByName["Perlengkapan Kantor"].Id, NamaProduk = "Kertas A4 1 rim", HargaSatuan = 58000m, Stok = 60 },
                new MasterProduk { KategoriId = kategoriByName["Perlengkapan Kantor"].Id, NamaProduk = "Pulpen gel (paket 12)", HargaSatuan = 42000m, Stok = 45 },
                new MasterProduk { KategoriId = kategoriByName["Perlengkapan Kantor"].Id, NamaProduk = "Stapler meja", HargaSatuan = 78000m, Stok = 16 });
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        if (!await dbContext.TransaksiPenjualans.AnyAsync(cancellationToken))
        {
            var productsByName = (await dbContext.MasterProduks.ToListAsync(cancellationToken))
                .GroupBy(produk => produk.NamaProduk)
                .ToDictionary(group => group.Key, group => group.OrderBy(produk => produk.Id).First());
            var fallbackProducts = await dbContext.MasterProduks
                .OrderBy(produk => produk.Id)
                .ToListAsync(cancellationToken);
            var today = DateTime.Today;
            var preferredSamples = new[]
            {
                (Customer: "Budi Santoso", Product: "Monitor 24 inci", Qty: 1),
                (Customer: "Siti Rahma", Product: "Keyboard mekanik", Qty: 2),
                (Customer: "Andi Wijaya", Product: "Kertas A4 1 rim", Qty: 5),
            };

            for (var index = 0; index < preferredSamples.Length; index++)
            {
                var sample = preferredSamples[index];
                var product = productsByName.GetValueOrDefault(sample.Product)
                    ?? fallbackProducts[index % fallbackProducts.Count];
                var subtotal = product.HargaSatuan * sample.Qty;
                var ppn = decimal.Round(subtotal * 0.025m, 2, MidpointRounding.AwayFromZero);
                dbContext.TransaksiPenjualans.Add(new TransaksiPenjualan
                {
                    KodeTransaksi = $"TRX-{today:yyyyMMdd}-{index + 1:D4}",
                    TanggalTransaksi = today.AddHours(9 + index),
                    NamaPelanggan = sample.Customer,
                    KategoriId = product.KategoriId,
                    ProdukId = product.Id,
                    HargaSatuan = product.HargaSatuan,
                    Qty = sample.Qty,
                    Subtotal = subtotal,
                    Ppn = ppn,
                    TotalHarga = subtotal + ppn,
                });
            }

            await dbContext.SaveChangesAsync(cancellationToken);
        }
    }
}