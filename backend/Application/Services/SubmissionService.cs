using System.Text.Json;
using ErpSdui.Api.Contracts.Submissions;
using ErpSdui.Api.Domain.Entities;
using ErpSdui.Api.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ErpSdui.Api.Application.Services;

public sealed class SubmissionService
{
    private static readonly HashSet<string> FieldTypes = new(StringComparer.Ordinal)
    {
        "TextInput",
        "SelectInput"
    };

    private readonly AppDbContext _db;

    public SubmissionService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<ServiceResult<SubmissionResponse>> SubmitAsync(string slug, SubmitFormRequest request)
    {
        var layout = await _db.LayoutDefinitions
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Slug == slug);

        if (layout is null)
        {
            return ServiceResult<SubmissionResponse>.NotFound($"Layout '{slug}' was not found.");
        }

        if (request.Payload.ValueKind != JsonValueKind.Object)
        {
            return ServiceResult<SubmissionResponse>.Validation(new[]
            {
                "Payload must be a JSON object."
            });
        }

        var fields = CollectFields(layout.SchemaJson);
        var errors = ValidatePayload(request.Payload, fields);
        if (errors.Count > 0)
        {
            return ServiceResult<SubmissionResponse>.Validation(errors);
        }

        var entity = new FormSubmission
        {
            LayoutId = layout.Id,
            PayloadJson = request.Payload.GetRawText(),
            SubmittedAt = DateTime.UtcNow
        };

        _db.FormSubmissions.Add(entity);
        await _db.SaveChangesAsync();

        return ServiceResult<SubmissionResponse>.Ok(new SubmissionResponse(
            entity.Id,
            entity.LayoutId,
            layout.Slug,
            entity.SubmittedAt));
    }

    private static List<FieldDescriptor> CollectFields(string schemaJson)
    {
        using var doc = JsonDocument.Parse(schemaJson);
        var fields = new List<FieldDescriptor>();
        Walk(doc.RootElement, fields);
        return fields;
    }

    private static void Walk(JsonElement node, List<FieldDescriptor> fields)
    {
        if (node.ValueKind != JsonValueKind.Object)
        {
            return;
        }

        if (node.TryGetProperty("type", out var typeProp) &&
            typeProp.ValueKind == JsonValueKind.String)
        {
            var type = typeProp.GetString();
            if (type is not null && FieldTypes.Contains(type) &&
                node.TryGetProperty("props", out var props) &&
                props.ValueKind == JsonValueKind.Object &&
                props.TryGetProperty("name", out var nameProp) &&
                nameProp.ValueKind == JsonValueKind.String)
            {
                var name = nameProp.GetString();
                if (!string.IsNullOrWhiteSpace(name))
                {
                    var required = props.TryGetProperty("required", out var requiredProp) &&
                                   requiredProp.ValueKind == JsonValueKind.True;

                    var options = ReadOptions(props);
                    fields.Add(new FieldDescriptor(name, type, required, options));
                }
            }
        }

        if (node.TryGetProperty("children", out var children) &&
            children.ValueKind == JsonValueKind.Array)
        {
            foreach (var child in children.EnumerateArray())
            {
                Walk(child, fields);
            }
        }
    }

    private static IReadOnlyList<string>? ReadOptions(JsonElement props)
    {
        if (!props.TryGetProperty("options", out var optionsProp) ||
            optionsProp.ValueKind != JsonValueKind.Array)
        {
            return null;
        }

        var options = new List<string>();
        foreach (var item in optionsProp.EnumerateArray())
        {
            if (item.ValueKind == JsonValueKind.String)
            {
                var value = item.GetString();
                if (value is not null)
                {
                    options.Add(value);
                }
            }
        }

        return options;
    }

    private static List<string> ValidatePayload(JsonElement payload, List<FieldDescriptor> fields)
    {
        var errors = new List<string>();
        var expectedNames = new HashSet<string>(StringComparer.Ordinal);

        foreach (var field in fields)
        {
            expectedNames.Add(field.Name);

            if (!payload.TryGetProperty(field.Name, out var value))
            {
                if (field.Required)
                {
                    errors.Add($"Field '{field.Name}' is required.");
                }

                continue;
            }

            if (value.ValueKind == JsonValueKind.Null)
            {
                if (field.Required)
                {
                    errors.Add($"Field '{field.Name}' is required.");
                }

                continue;
            }

            if (value.ValueKind != JsonValueKind.String)
            {
                errors.Add($"Field '{field.Name}' must be a string.");
                continue;
            }

            var text = value.GetString() ?? string.Empty;
            if (field.Required && string.IsNullOrWhiteSpace(text))
            {
                errors.Add($"Field '{field.Name}' is required.");
                continue;
            }

            if (field.Type == "SelectInput" &&
                field.Options is not null &&
                field.Options.Count > 0 &&
                !string.IsNullOrEmpty(text) &&
                !field.Options.Contains(text))
            {
                errors.Add($"Field '{field.Name}' must be one of the allowed options.");
            }
        }

        foreach (var property in payload.EnumerateObject())
        {
            if (!expectedNames.Contains(property.Name))
            {
                errors.Add($"Unknown field '{property.Name}'.");
            }
        }

        return errors;
    }

    private sealed record FieldDescriptor(
        string Name,
        string Type,
        bool Required,
        IReadOnlyList<string>? Options);
}