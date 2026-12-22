namespace NonTransitiveGame.Models;

public sealed record StartRoundRequest(List<string>? Moves);

public sealed record StartRoundResponse(string RoundId, string Hmac);

public sealed record PlayRoundRequest(string? RoundId, int? PlayerMoveIndex);

public sealed record PlayRoundResponse(
    string RoundId,
    string PlayerMove,
    string ComputerMove,
    string Outcome,
    string SecretKey,
    string Hmac);

public sealed record AskAssistantRequest(List<string>? Moves, string? Question);

public sealed record AskAssistantResponse(string Answer);
