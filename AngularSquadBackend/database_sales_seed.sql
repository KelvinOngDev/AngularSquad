CREATE DATABASE IF NOT EXISTS `AngularSquad`;
USE `AngularSquad`;

CREATE TABLE IF NOT EXISTS `MasterKategori` (
    `Id` int NOT NULL AUTO_INCREMENT,
    `NamaKategori` varchar(100) NOT NULL,
    PRIMARY KEY (`Id`)
) ENGINE=InnoDB;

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

INSERT INTO `MasterKategori` (`Id`, `NamaKategori`) VALUES
    (1, 'Elektronik'),
    (2, 'Aksesoris Komputer'),
    (3, 'Perlengkapan Kantor')
ON DUPLICATE KEY UPDATE `NamaKategori` = VALUES(`NamaKategori`);

INSERT INTO `MasterProduk` (`Id`, `KategoriId`, `NamaProduk`, `HargaSatuan`, `Stok`) VALUES
    (1, 1, 'Monitor 24 inci', 2450000.00, 12),
    (2, 1, 'Webcam HD', 625000.00, 18),
    (3, 1, 'Speaker USB', 350000.00, 20),
    (4, 2, 'Keyboard mekanik', 875000.00, 15),
    (5, 2, 'Mouse nirkabel', 325000.00, 30),
    (6, 2, 'USB hub 4-port', 185000.00, 25),
    (7, 3, 'Kertas A4 1 rim', 58000.00, 60),
    (8, 3, 'Pulpen gel (paket 12)', 42000.00, 45),
    (9, 3, 'Stapler meja', 78000.00, 16)
ON DUPLICATE KEY UPDATE
    `KategoriId` = VALUES(`KategoriId`),
    `NamaProduk` = VALUES(`NamaProduk`),
    `HargaSatuan` = VALUES(`HargaSatuan`),
    `Stok` = VALUES(`Stok`);

INSERT INTO `TransaksiPenjualan`
    (`Id`, `KodeTransaksi`, `TanggalTransaksi`, `NamaPelanggan`, `KategoriId`, `ProdukId`, `HargaSatuan`, `Qty`, `Subtotal`, `Ppn`, `TotalHarga`) VALUES
    (1, 'TRX-20261201-0001', '2026-12-01 09:00:00', 'Budi Santoso', 1, 1, 2450000.00, 1, 2450000.00, 61250.00, 2511250.00),
    (2, 'TRX-20261201-0002', '2026-12-01 10:00:00', 'Siti Rahma', 2, 4, 875000.00, 2, 1750000.00, 43750.00, 1793750.00),
    (3, 'TRX-20261201-0003', '2026-12-01 11:00:00', 'Andi Wijaya', 3, 7, 58000.00, 5, 290000.00, 7250.00, 297250.00)
ON DUPLICATE KEY UPDATE
    `KodeTransaksi` = VALUES(`KodeTransaksi`),
    `TanggalTransaksi` = VALUES(`TanggalTransaksi`),
    `NamaPelanggan` = VALUES(`NamaPelanggan`),
    `KategoriId` = VALUES(`KategoriId`),
    `ProdukId` = VALUES(`ProdukId`),
    `HargaSatuan` = VALUES(`HargaSatuan`),
    `Qty` = VALUES(`Qty`),
    `Subtotal` = VALUES(`Subtotal`),
    `Ppn` = VALUES(`Ppn`),
    `TotalHarga` = VALUES(`TotalHarga`);