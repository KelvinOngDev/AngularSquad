using System.Linq.Expressions;
using AngularSquadBackend.Data;
using AngularSquadBackend.Dtos;
using AngularSquadBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AngularSquadBackend.Controllers;

[ApiController]
[Route("api/produk")]
public class ProdukController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<MasterProdukResponse>>> GetAll(CancellationToken cancellationToken)
    {
        var products = await GetProducts()
            .OrderBy(produk => produk.Id)
            .Select(ProductProjection)
            .ToListAsync(cancellationToken);

        return Ok(products);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<MasterProdukResponse>> GetById(int id, CancellationToken cancellationToken)
    {
        var product = await GetProducts()
            .Where(produk => produk.Id == id)
            .Select(ProductProjection)
            .SingleOrDefaultAsync(cancellationToken);

        return product is null ? NotFound() : Ok(product);
    }

    [HttpGet("by-kategori/{kategoriId:int}")]
    public async Task<ActionResult<IEnumerable<MasterProdukResponse>>> GetByKategori(
        int kategoriId,
        CancellationToken cancellationToken)
    {
        if (!await dbContext.MasterKategoris.AnyAsync(kategori => kategori.Id == kategoriId, cancellationToken))
        {
            return NotFound();
        }

        var products = await GetProducts()
            .Where(produk => produk.KategoriId == kategoriId)
            .OrderBy(produk => produk.Id)
            .Select(ProductProjection)
            .ToListAsync(cancellationToken);

        return Ok(products);
    }

    [HttpPost]
    public async Task<ActionResult<MasterProdukResponse>> Create(
        MasterProdukRequest request,
        CancellationToken cancellationToken)
    {
        if (!await dbContext.MasterKategoris.AnyAsync(kategori => kategori.Id == request.KategoriId, cancellationToken))
        {
            return BadRequest("KategoriId tidak ditemukan.");
        }

        var product = new MasterProduk
        {
            KategoriId = request.KategoriId,
            NamaProduk = request.NamaProduk.Trim(),
            HargaSatuan = request.HargaSatuan,
            Stok = request.Stok,
        };
        dbContext.MasterProduks.Add(product);
        await dbContext.SaveChangesAsync(cancellationToken);

        var response = await GetProducts()
            .Where(item => item.Id == product.Id)
            .Select(ProductProjection)
            .SingleAsync(cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = product.Id }, response);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        MasterProdukRequest request,
        CancellationToken cancellationToken)
    {
        var product = await dbContext.MasterProduks.FindAsync([id], cancellationToken);
        if (product is null)
        {
            return NotFound();
        }

        if (!await dbContext.MasterKategoris.AnyAsync(kategori => kategori.Id == request.KategoriId, cancellationToken))
        {
            return BadRequest("KategoriId tidak ditemukan.");
        }

        product.KategoriId = request.KategoriId;
        product.NamaProduk = request.NamaProduk.Trim();
        product.HargaSatuan = request.HargaSatuan;
        product.Stok = request.Stok;
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var product = await dbContext.MasterProduks.FindAsync([id], cancellationToken);
        if (product is null)
        {
            return NotFound();
        }

        if (await dbContext.TransaksiPenjualans.AnyAsync(transaksi => transaksi.ProdukId == id, cancellationToken))
        {
            return Conflict("Produk masih digunakan oleh transaksi.");
        }

        dbContext.MasterProduks.Remove(product);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    private IQueryable<MasterProduk> GetProducts() => dbContext.MasterProduks.AsNoTracking();

    private static readonly Expression<Func<MasterProduk, MasterProdukResponse>> ProductProjection = produk =>
        new MasterProdukResponse(
            produk.Id,
            produk.KategoriId,
            produk.Kategori.NamaKategori,
            produk.NamaProduk,
            produk.HargaSatuan,
            produk.Stok);
}