using System.Text.Json;

namespace ErpSdui.Api.Contracts.Layouts;

public sealed class CreateLayoutRequest
{
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public JsonElement Schema { get; set; }
    public bool IsPublished { get; set; }
}