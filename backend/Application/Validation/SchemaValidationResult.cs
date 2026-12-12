namespace ErpSdui.Api.Application.Validation;

public sealed class SchemaValidationResult
{
    public List<string> Errors { get; } = new();

    public bool IsValid => Errors.Count == 0;

    public void Add(string path, string message)
    {
        Errors.Add($"{path}: {message}");
    }
}