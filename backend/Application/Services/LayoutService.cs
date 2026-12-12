using System.Text.Json;
using ErpSdui.Api.Application.Validation;
using ErpSdui.Api.Contracts.Layouts;
using ErpSdui.Api.Domain.Entities;
using ErpSdui.Api.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ErpSdui.Api.Application.Services;

public sealed class LayoutService
{
    private static readonly HashSet<string> AllowedCategories = new(StringComparer.OrdinalIgnoreCase)
    {
        "Form",
        "Dashboard"
    };

    private readonly AppDbContext _db;
    private readonly LayoutSchemaValidator _validator;

    public LayoutService(AppDbContext db, LayoutSchemaValidator validator)
    {
        _db = db;
        _validator = validator;
    }

    public async Task<List<LayoutListItemResponse>> GetAllAsync()
    {
        return await _db.LayoutDefinitions
            .AsNoTracking()
            .OrderByDescending(x => x.UpdatedAt)
            .Select(x => new LayoutListItemResponse(
                x.Id,
                x.Slug,
                x.Title,
                x.Category,
                x.IsPublished,
                x.CreatedAt,
                x.UpdatedAt))
            .ToListAsync();
    }

    public async Task<ServiceResult<LayoutResponse>> GetBySlugAsync(string slug)
    {
        var entity = await _db.LayoutDefinitions
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Slug == slug);

        if (entity is null)
        {
            return ServiceResult<LayoutResponse>.NotFound($"Layout '{slug}' was not found.");
        }

        return ServiceResult<LayoutResponse>.Ok(MapToResponse(entity));
    }

    public async Task<ServiceResult<LayoutResponse>> CreateAsync(CreateLayoutRequest request)
    {
        var errors = ValidateRequest(request.Slug, request.Title, request.Category, request.Schema);
        if (errors.Count > 0)
        {
            return ServiceResult<LayoutResponse>.Validation(errors);
        }

        var slug = request.Slug.Trim();
        var slugExists = await _db.LayoutDefinitions.AnyAsync(x => x.Slug == slug);
        if (slugExists)
        {
            return ServiceResult<LayoutResponse>.Conflict($"A layout with slug '{slug}' already exists.");
        }

        var entity = new LayoutDefinition
        {
            Slug = slug,
            Title = request.Title.Trim(),
            Category = request.Category.Trim(),
            SchemaJson = request.Schema.GetRawText(),
            IsPublished = request.IsPublished
        };

        _db.LayoutDefinitions.Add(entity);
        await _db.SaveChangesAsync();

        return ServiceResult<LayoutResponse>.Ok(MapToResponse(entity));
    }

    public async Task<ServiceResult<LayoutResponse>> UpdateAsync(Guid id, UpdateLayoutRequest request)
    {
        var entity = await _db.LayoutDefinitions.FirstOrDefaultAsync(x => x.Id == id);
        if (entity is null)
        {
            return ServiceResult<LayoutResponse>.NotFound($"Layout '{id}' was not found.");
        }

        var errors = ValidateRequest(request.Slug, request.Title, request.Category, request.Schema);
        if (errors.Count > 0)
        {
            return ServiceResult<LayoutResponse>.Validation(errors);
        }

        var slug = request.Slug.Trim();
        var slugExists = await _db.LayoutDefinitions.AnyAsync(x => x.Slug == slug && x.Id != id);
        if (slugExists)
        {
            return ServiceResult<LayoutResponse>.Conflict($"A layout with slug '{slug}' already exists.");
        }

        entity.Slug = slug;
        entity.Title = request.Title.Trim();
        entity.Category = request.Category.Trim();
        entity.SchemaJson = request.Schema.GetRawText();
        entity.IsPublished = request.IsPublished;

        await _db.SaveChangesAsync();

        return ServiceResult<LayoutResponse>.Ok(MapToResponse(entity));
    }

    private List<string> ValidateRequest(string slug, string title, string category, JsonElement schema)
    {
        var errors = new List<string>();

        if (string.IsNullOrWhiteSpace(slug))
        {
            errors.Add("Slug is required.");
        }

        if (string.IsNullOrWhiteSpace(title))
        {
            errors.Add("Title is required.");
        }

        if (string.IsNullOrWhiteSpace(category))
        {
            errors.Add("Category is required.");
        }
        else if (!AllowedCategories.Contains(category.Trim()))
        {
            errors.Add("Category must be either 'Form' or 'Dashboard'.");
        }

        var schemaResult = _validator.Validate(schema);
        errors.AddRange(schemaResult.Errors);

        return errors;
    }

    private static LayoutResponse MapToResponse(LayoutDefinition entity)
    {
        return new LayoutResponse(
            entity.Id,
            entity.Slug,
            entity.Title,
            entity.Category,
            ParseSchemaJson(entity.SchemaJson),
            entity.IsPublished,
            entity.CreatedAt,
            entity.UpdatedAt);
    }

    private static JsonElement ParseSchemaJson(string schemaJson)
    {
        using var doc = JsonDocument.Parse(schemaJson);
        return doc.RootElement.Clone();
    }
}