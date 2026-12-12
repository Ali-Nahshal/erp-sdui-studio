using ErpSdui.Api.Application.Services;
using ErpSdui.Api.Contracts.Common;
using ErpSdui.Api.Contracts.Layouts;
using Microsoft.AspNetCore.Mvc;

namespace ErpSdui.Api.Controllers;

[ApiController]
[Route("api/layouts")]
public sealed class LayoutsController : ControllerBase
{
	private readonly LayoutService _layouts;

	public LayoutsController(LayoutService layouts)
	{
		_layouts = layouts;
	}

	/// <summary>List every saved layout (no schema payload).</summary>
	[HttpGet]
	[ProducesResponseType(typeof(IReadOnlyList<LayoutListItemResponse>), StatusCodes.Status200OK)]
	public async Task<ActionResult<IReadOnlyList<LayoutListItemResponse>>> GetAll()
	{
		var items = await _layouts.GetAllAsync();
		return Ok(items);
	}

	/// <summary>Fetch one layout, including its recursive schema tree.</summary>
	[HttpGet("{slug}")]
	[ProducesResponseType(typeof(LayoutResponse), StatusCodes.Status200OK)]
	[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status404NotFound)]
	public async Task<ActionResult<LayoutResponse>> GetBySlug(string slug)
	{
		var result = await _layouts.GetBySlugAsync(slug);
		if (!result.IsSuccess)
		{
			return ToError(result);
		}

		return Ok(result.Value);
	}

	/// <summary>Create a new layout definition.</summary>
	[HttpPost]
	[ProducesResponseType(typeof(LayoutResponse), StatusCodes.Status201Created)]
	[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status400BadRequest)]
	[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status409Conflict)]
	public async Task<ActionResult<LayoutResponse>> Create([FromBody] CreateLayoutRequest request)
	{
		var result = await _layouts.CreateAsync(request);
		if (!result.IsSuccess)
		{
			return ToError(result);
		}

		var created = result.Value!;
		return CreatedAtAction(nameof(GetBySlug), new { slug = created.Slug }, created);
	}

	/// <summary>Replace a layout definition (schema is replaced wholesale).</summary>
	[HttpPut("{id:guid}")]
	[ProducesResponseType(typeof(LayoutResponse), StatusCodes.Status200OK)]
	[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status400BadRequest)]
	[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status404NotFound)]
	[ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status409Conflict)]
	public async Task<ActionResult<LayoutResponse>> Update(Guid id, [FromBody] UpdateLayoutRequest request)
	{
		var result = await _layouts.UpdateAsync(id, request);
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