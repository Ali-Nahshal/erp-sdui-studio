using ErpSdui.Api.Application.Services;
using ErpSdui.Api.Contracts.Common;
using ErpSdui.Api.Contracts.Submissions;
using Microsoft.AspNetCore.Mvc;

namespace ErpSdui.Api.Controllers;

[ApiController]
[Route("api/submissions")]
public sealed class SubmissionsController : ControllerBase
{
    private readonly SubmissionService _submissions;

    public SubmissionsController(SubmissionService submissions)
    {
        _submissions = submissions;
    }

    /// <summary>Validate and store a form submission for the given layout slug.</summary>
    [HttpPost("{slug}")]
    [ProducesResponseType(typeof(SubmissionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<SubmissionResponse>> Submit(string slug, [FromBody] SubmitFormRequest request)
    {
        var result = await _submissions.SubmitAsync(slug, request);
        if (!result.IsSuccess)
        {
            return ToError(result);
        }

        return Ok(result.Value);
    }

    private ActionResult ToError<T>(ServiceResult<T> result)
    {
        return result.ErrorKind switch
        {
            ServiceErrorKind.Validation => BadRequest(
                new ApiErrorResponse("Validation failed.", result.Errors)),
            ServiceErrorKind.NotFound => NotFound(
                new ApiErrorResponse("Resource not found.", result.Errors)),
            ServiceErrorKind.Conflict => Conflict(
                new ApiErrorResponse("Conflict.", result.Errors)),
            _ => StatusCode(
                StatusCodes.Status500InternalServerError,
                new ApiErrorResponse("Unexpected error.", Array.Empty<string>()))
        };
    }
}