using Microsoft.AspNetCore.Mvc;
using NonTransitiveGame.Models;
using NonTransitiveGame.Services;

namespace NonTransitiveGame.Controllers;

[ApiController]
[Route("api/assistant")]
public sealed class AssistantController(MoveValidator moveValidator, GeminiClient geminiClient) : ControllerBase
{
    [HttpPost("ask")]
    public async Task<ActionResult<AskAssistantResponse>> Ask([FromBody] AskAssistantRequest? request, CancellationToken cancellationToken)
    {
        if (!moveValidator.TryNormalize(request?.Moves, out var moves, out var error))
        {
            return BadRequest(new { message = error });
        }
        if (string.IsNullOrWhiteSpace(request?.Question))
        {
            return BadRequest(new { message = "Question cannot be empty." });
        }

        var question = request.Question.Trim();
        if (question.Length > 500)
        {
            return BadRequest(new { message = "Question is too long." });
        }

        try
        {
            var answer = await geminiClient.AskAsync(moves, question, cancellationToken);
            return Ok(new AskAssistantResponse(answer));
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(503, new { message = ex.Message });
        }
        catch (HttpRequestException ex) when (ex.StatusCode is not null)
        {
            return StatusCode(502, new { message = $"Gemini API error ({(int)ex.StatusCode})." });
        }
        catch (HttpRequestException)
        {
            return StatusCode(502, new { message = "Could not reach Gemini API." });
        }
        catch (TaskCanceledException) when (HttpContext?.RequestAborted.IsCancellationRequested != true)
        {
            return StatusCode(504, new { message = "Gemini API request timed out." });
        }
    }
}
