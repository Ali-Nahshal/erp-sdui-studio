using System.Text.Json;

namespace ErpSdui.Api.Contracts.Layouts;

public sealed record LayoutResponse(
    Guid Id,
    string Slug,
    string Title,
    string Category,
    JsonElement Schema,
    bool IsPublished,
    DateTime CreatedAt,
    DateTime UpdatedAt
    );