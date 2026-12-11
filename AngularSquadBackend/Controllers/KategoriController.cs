using AngularSquadBackend.Data;
using AngularSquadBackend.Dtos;
using AngularSquadBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AngularSquadBackend.Controllers;

[ApiController]
[Route("api/kategori")]
public class KategoriController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<MasterKategoriResponse>>> GetAll(CancellationToken cancellationToken)
    {
        var categories = await dbContext.MasterKategoris
            .AsNoTracking()
            .OrderBy(kategori => kategori.Id)
            .Select(kategori => new MasterKategoriResponse(kategori.Id, kategori.NamaKategori))
            .ToListAsync(cancellationToken);

        return Ok(categories);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<MasterKategoriResponse>> GetById(int id, CancellationToken cancellationToken)
    {
        var category = await dbContext.MasterKategoris
            .AsNoTracking()
            .Where(kategori => kategori.Id == id)
            .Select(kategori => new MasterKategoriResponse(kategori.Id, kategori.NamaKategori))
            .SingleOrDefaultAsync(cancellationToken);

        return category is null ? NotFound() : Ok(category);
    }

    [HttpPost]
    public async Task<ActionResult<MasterKategoriResponse>> Create(
        MasterKategoriRequest request,
        CancellationToken cancellationToken)
    {
        var category = new MasterKategori { NamaKategori = request.NamaKategori.Trim() };
        dbContext.MasterKategoris.Add(category);
        await dbContext.SaveChangesAsync(cancellationToken);

        var response = new MasterKategoriResponse(category.Id, category.NamaKategori);
        return CreatedAtAction(nameof(GetById), new { id = category.Id }, response);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        MasterKategoriRequest request,
        CancellationToken cancellationToken)
    {
        var category = await dbContext.MasterKategoris.FindAsync([id], cancellationToken);
        if (category is null)
        {
            return NotFound();
        }

        category.NamaKategori = request.NamaKategori.Trim();
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var category = await dbContext.MasterKategoris.FindAsync([id], cancellationToken);
        if (category is null)
        {
            return NotFound();
        }

        if (await dbContext.MasterProduks.AnyAsync(produk => produk.KategoriId == id, cancellationToken)
            || await dbContext.TransaksiPenjualans.AnyAsync(transaksi => transaksi.KategoriId == id, cancellationToken))
        {
            return Conflict("Kategori masih digunakan oleh produk atau transaksi.");
        }

        dbContext.MasterKategoris.Remove(category);
        await dbContext.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}