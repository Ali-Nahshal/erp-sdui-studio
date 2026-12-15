using System.Text.Json;

namespace ErpSdui.Api.Contracts.Submissions;

public sealed class SubmitFormRequest
{
    public JsonElement Payload { get; set; }
}