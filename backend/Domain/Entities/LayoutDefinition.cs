namespace ErpSdui.Api.Domain.Entities;

/// <summary>
/// A saved screen blueprint: the recursive UI node tree plus its routing metadata.
/// </summary>
public class LayoutDefinition
{
  public Guid Id {get; set;} = Guid.NewGuid();

  /// <summary>URL-safe unique key, e.g. "customer-onboarding". Unique index.</summary>
  public string Slug {get; set;} = string.Empty;

  public string Title {get; set;} = string.Empty;

  /// <summary>"Form" or "Dashboard". Validated in the service layer, not the DB.</summary>
  public string Category {get; set;} = string.Empty;

  /// <summary>Serialized recursive node tree. Stored as nvarchar(max).</summary>
  public string SchemaJson {get; set;} = "{}";

  public bool IsPublished {get; set;}

  public DateTime CreatedAt {get; set;} = DateTime.UtcNow;

  public DateTime UpdatedAt {get; set;} = DateTime.UtcNow;

  public ICollection<FormSubmission> Submissions {get; set;} = new List<FormSubmission>();
  
}