namespace ErpSdui.Api.Contracts.Layouts;

public sealed record LayoutListItemResponse(
    Guid Id,
    string Slug,
    string Title,
    string Category,
    bool IsPublished,
    DateTime CreatedAt,
    DateTime UpdatedAt
    );