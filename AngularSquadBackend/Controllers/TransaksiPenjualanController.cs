using System.Linq.Expressions;
using AngularSquadBackend.Data;
using AngularSquadBackend.Dtos;
using AngularSquadBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AngularSquadBackend.Controllers;

[ApiController]
[Route("api/transaksi")]
public class TransaksiPenjualanController(AppDbContext dbContext) : ControllerBase
{
    private const decimal MaximumMoney = 9999999999999999.99m;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TransaksiPenjualanResponse>>> GetAll(CancellationToken cancellationToken)
    {
        var transactions = await GetTransactions()
            .OrderByDescending(transaksi => transaksi.TanggalTransaksi)
            .ThenByDescending(transaksi => transaksi.Id)
            .Select(TransactionProjection)
            .ToListAsync(cancellationToken);

        return Ok(transactions);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TransaksiPenjualanResponse>> GetById(int id, CancellationToken cancellationToken)
    {
        var transaction = await GetTransactions()
            .Where(transaksi => transaksi.Id == id)
            .Select(TransactionProjection)
            .SingleOrDefaultAsync(cancellationToken);

        return transaction is null ? NotFound() : Ok(transaction);
    }

    [HttpPost]
    public async Task<ActionResult<TransaksiPenjualanResponse>> Create(
        TransaksiPenjualanRequest request,
        CancellationToken cancellationToken)
    {
        var validation = await ValidateRequest(request, cancellationToken);
        if (validation is not null)
        {
            return BadRequest(validation);
        }

        if (request.TanggalTransaksi == default)
        {
            return BadRequest("TanggalTransaksi wajib diisi.");
        }

        var transaction = new TransaksiPenjualan
        {
            KodeTransaksi = await GenerateKodeTransaksi(request.TanggalTransaksi, cancellationToken),
            TanggalTransaksi = request.TanggalTransaksi,
            NamaPelanggan = request.NamaPelanggan.Trim(),
            KategoriId = request.KategoriId,
            ProdukId = request.ProdukId,
            HargaSatuan = request.HargaSatuan,
            Qty = request.Qty,
        };
        CalculateTotals(transaction);

        dbContext.TransaksiPenjualans.Add(transaction);
        await dbContext.SaveChangesAsync(cancellationToken);

        var response = await GetTransactions()
            .Where(item => item.Id == transaction.Id)
            .Select(TransactionProjection)
            .SingleAsync(cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = transaction.Id }, response);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        TransaksiPenjualanRequest request,
        CancellationToken cancellationToken)
    {
        var transaction = await dbContext.TransaksiPenjualans.FindAsync([id], cancellationToken);
        if (transaction is null)
        {
            return NotFound();
        }

        var validation = await ValidateRequest(request, cancellationToken);
        if (validation is not null)
        {
            return BadRequest(validation);
        }

        if (request.TanggalTransaksi == default)
        {
            return BadRequest("TanggalTransaksi wajib diisi.");
        }

        transaction.TanggalTransaksi = request.TanggalTransaksi;
        transaction.NamaPelanggan = request.NamaPelanggan.Trim();
        transaction.KategoriId = request.KategoriId;
        transaction.ProdukId = request.ProdukId;
        transaction.HargaSatuan = request.HargaSatuan;
        transaction.Qty = request.Qty;
        CalculateTotals(transaction);

        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var transaction = await dbContext.TransaksiPenjualans.FindAsync([id], cancellationToken);
        if (transaction is null)
        {
            return NotFound();
        }

        dbContext.TransaksiPenjualans.Remove(transaction);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpPost("bulk-delete")]
    public async Task<IActionResult> BulkDelete([FromBody] List<int> ids, CancellationToken cancellationToken)
    {
        var uniqueIds = ids.Distinct().ToArray();
        if (uniqueIds.Length == 0 || uniqueIds.Any(id => id <= 0))
        {
            return BadRequest("Provide at least one valid transaction id.");
        }

        var deletedCount = await dbContext.TransaksiPenjualans
            .Where(transaksi => uniqueIds.Contains(transaksi.Id))
            .ExecuteDeleteAsync(cancellationToken);

        return Ok(new { DeletedCount = deletedCount });
    }

    private async Task<string?> ValidateRequest(
        TransaksiPenjualanRequest request,
        CancellationToken cancellationToken)
    {
        if (request.HargaSatuan > MaximumMoney / request.Qty
            || request.HargaSatuan * request.Qty > MaximumMoney / 1.025m)
        {
            return "Nilai transaksi melebihi batas decimal(18,2).";
        }

        var categoryExists = await dbContext.MasterKategoris
            .AnyAsync(kategori => kategori.Id == request.KategoriId, cancellationToken);
        if (!categoryExists)
        {
            return "KategoriId tidak ditemukan.";
        }

        var productMatchesCategory = await dbContext.MasterProduks
            .AnyAsync(produk => produk.Id == request.ProdukId && produk.KategoriId == request.KategoriId, cancellationToken);
        return productMatchesCategory ? null : "ProdukId tidak ditemukan dalam kategori yang dipilih.";
    }

    private async Task<string> GenerateKodeTransaksi(DateTime date, CancellationToken cancellationToken)
    {
        var prefix = $"TRX-{date:yyyyMMdd}-";
        var existingCodes = await dbContext.TransaksiPenjualans
            .Where(transaksi => transaksi.KodeTransaksi.StartsWith(prefix))
            .Select(transaksi => transaksi.KodeTransaksi)
            .ToListAsync(cancellationToken);

        var nextNumber = existingCodes
            .Select(code => int.TryParse(code.AsSpan(prefix.Length), out var number) ? number : 0)
            .DefaultIfEmpty(0)
            .Max() + 1;

        return $"{prefix}{nextNumber:D4}";
    }

    private static void CalculateTotals(TransaksiPenjualan transaction)
    {
        transaction.Subtotal = transaction.HargaSatuan * transaction.Qty;
        transaction.Ppn = decimal.Round(transaction.Subtotal * 0.025m, 2, MidpointRounding.AwayFromZero);
        transaction.TotalHarga = transaction.Subtotal + transaction.Ppn;
    }

    private IQueryable<TransaksiPenjualan> GetTransactions() => dbContext.TransaksiPenjualans.AsNoTracking();

    private static readonly Expression<Func<TransaksiPenjualan, TransaksiPenjualanResponse>> TransactionProjection = transaksi =>
        new TransaksiPenjualanResponse(
            transaksi.Id,
            transaksi.KodeTransaksi,
            transaksi.TanggalTransaksi,
            transaksi.NamaPelanggan,
            transaksi.KategoriId,
            transaksi.Kategori.NamaKategori,
            transaksi.ProdukId,
            transaksi.Produk.NamaProduk,
            transaksi.HargaSatuan,
            transaksi.Qty,
            transaksi.Subtotal,
            transaksi.Ppn,
            transaksi.TotalHarga);
}