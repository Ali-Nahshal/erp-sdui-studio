using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace ErpSdui.Api.Infrastructure.Data.ValueConverters;

/// <summary>
/// SQL Server's datetime2 stores no timezone, so EF materializes DateTime with
/// Kind=Unspecified and System.Text.Json then omits the trailing 'Z'. This converter
/// normalizes to UTC on write and restores Kind=Utc on read, so every JSON payload
/// carries an unambiguous UTC timestamp.
/// </summary>
public static class UtcDateTimeConverter
{
    public static readonly ValueConverter<DateTime, DateTime> Instance = new(
        v => v.Kind == DateTimeKind.Utc ? v : v.ToUniversalTime(),
        v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
}