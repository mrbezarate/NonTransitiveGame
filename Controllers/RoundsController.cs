using System.Security.Cryptography;
using Microsoft.AspNetCore.Mvc;
using NonTransitiveGame.Models;
using NonTransitiveGame.Services;

namespace NonTransitiveGame.Controllers;

[ApiController]
[Route("api/rounds")]
public sealed class RoundsController(MoveValidator moveValidator, RuleJudge ruleJudge, RoundStore roundStore) : ControllerBase
{
    [HttpPost("start")]
    public ActionResult<StartRoundResponse> Start([FromBody] StartRoundRequest? request)
    {
        if (!moveValidator.TryNormalize(request?.Moves, out var moves, out var error))
        {
            return BadRequest(new { message = error });
        }

        var computerIndex = RandomNumberGenerator.GetInt32(moves.Count);
        var keyBytes = HmacProof.GenerateKey();
        var secretKey = Convert.ToHexString(keyBytes);
        var hmac = HmacProof.ComputeHex(keyBytes, moves[computerIndex]);

        var round = new PendingRound(
            Guid.NewGuid().ToString("N"),
            moves,
            computerIndex,
            secretKey,
            hmac,
            DateTime.UtcNow);
        roundStore.Save(round);

        return Ok(new StartRoundResponse(round.Id, round.Hmac));
    }

    [HttpPost("play")]
    public ActionResult<PlayRoundResponse> Play([FromBody] PlayRoundRequest? request)
    {
        if (string.IsNullOrWhiteSpace(request?.RoundId))
        {
            return BadRequest(new { message = "Round id is required." });
        }

        var pending = roundStore.Peek(request.RoundId);
        if (pending is null)
        {
            return NotFound(new { message = "Round expired or already played." });
        }

        if (request.PlayerMoveIndex is not int moveIndex || moveIndex < 0 || moveIndex >= pending.Moves.Count)
        {
            return BadRequest(new { message = "Invalid move index." });
        }

        if (!roundStore.TryTake(request.RoundId, out var round) || round is null)
        {
            return NotFound(new { message = "Round expired or already played." });
        }

        var outcome = ruleJudge.Judge(moveIndex, round.ComputerIndex, round.Moves.Count);
        return Ok(new PlayRoundResponse(
            round.Id,
            round.Moves[moveIndex],
            round.Moves[round.ComputerIndex],
            outcome,
            round.SecretKey,
            round.Hmac));
    }
}
