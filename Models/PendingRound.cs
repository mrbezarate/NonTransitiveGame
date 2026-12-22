namespace NonTransitiveGame.Models;

public sealed record PendingRound(
    string Id,
    IReadOnlyList<string> Moves,
    int ComputerIndex,
    string SecretKey,
    string Hmac,
    DateTime CreatedAt);
