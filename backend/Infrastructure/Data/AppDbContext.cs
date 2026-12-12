using ErpSdui.Api.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using ErpSdui.Api.Infrastructure.Data.ValueConverters;

namespace ErpSdui.Api.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // DbSet property names become the table names: LayoutDefinitions, FormSubmissions.
    public DbSet<LayoutDefinition> LayoutDefinitions => Set<LayoutDefinition>();
    public DbSet<FormSubmission> FormSubmissions => Set<FormSubmission>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<LayoutDefinition>(entity =>
        {
            entity.Property(e => e.Slug).HasMaxLength(200);
            entity.Property(e => e.Title).HasMaxLength(200);
            entity.Property(e => e.Category).HasMaxLength(20);

            entity.Property(e => e.CreatedAt).HasConversion(UtcDateTimeConverter.Instance);
            entity.Property(e => e.UpdatedAt).HasConversion(UtcDateTimeConverter.Instance);

            entity.HasIndex(e => e.Slug).IsUnique();
        });

        modelBuilder.Entity<FormSubmission>(entity =>
        {
            entity.Property(e => e.SubmittedAt).HasConversion(UtcDateTimeConverter.Instance);

            entity.HasOne(e => e.Layout)
                  .WithMany(l => l.Submissions)
                  .HasForeignKey(e => e.LayoutId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
    }

    public override int SaveChanges()
    {
        ApplyTimestamps();
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        ApplyTimestamps();
        return base.SaveChangesAsync(cancellationToken);
    }

    private void ApplyTimestamps()
    {
        var now = DateTime.UtcNow;

        foreach (var entry in ChangeTracker.Entries<LayoutDefinition>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                entry.Entity.UpdatedAt = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
            }
        }
    }
}