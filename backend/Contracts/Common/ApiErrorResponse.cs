namespace ErpSdui.Api.Contracts.Common;

/// <summary>Uniform error body for every non-2xx response we produce.</summary>
public sealed record ApiErrorResponse(string Message, IReadOnlyList<string> Errors);