namespace ErpSdui.Api.Domain.Entities;

/// <summary>
/// One set of answers for one layout. The payload is a flat JSON object keyed by field name.
/// </summary>
public class FormSubmission
{
  public Guid Id {get; set;} = Guid.NewGuid();

  public Guid LayoutId {get; set;}

  public LayoutDefinition Layout {get; set;} = null!;

  /// <summary>Flat key/value answers, e.g. {"companyName":"Acme"}. nvarchar(max).</summary>
  public string PayloadJson {get; set;} = "{}";

  public DateTime SubmittedAt {get; set;} = DateTime.UtcNow;
}