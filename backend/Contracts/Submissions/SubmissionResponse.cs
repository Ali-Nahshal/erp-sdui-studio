namespace ErpSdui.Api.Contracts.Submissions;

public sealed record SubmissionResponse(
    Guid Id,
    Guid LayoutId,
    string LayoutSlug,
    DateTime SubmittedAt);