namespace ErpSdui.Api.Application.Services;

public enum ServiceErrorKind
{
    None,
    Validation,
    NotFound,
    Conflict
}

public sealed class ServiceResult<T>
{
    public T? Value { get; private init; }
    public List<string> Errors { get; private init; } = new();
    public ServiceErrorKind ErrorKind { get; private init; } = ServiceErrorKind.None;

    public bool IsSuccess => ErrorKind == ServiceErrorKind.None;

    public static ServiceResult<T> Ok(T value) => new() { Value = value };

    public static ServiceResult<T> Validation(IEnumerable<string> errors) =>
        new() { ErrorKind = ServiceErrorKind.Validation, Errors = errors.ToList() };

    public static ServiceResult<T> NotFound(string message) =>
        new() { ErrorKind = ServiceErrorKind.NotFound, Errors = new List<string> { message } };

    public static ServiceResult<T> Conflict(string message) =>
        new() { ErrorKind = ServiceErrorKind.Conflict, Errors = new List<string> { message } };
}