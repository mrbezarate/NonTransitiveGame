using System.Collections.Concurrent;
using NonTransitiveGame.Models;

namespace NonTransitiveGame.Services;

public sealed class RoundStore
{
    private static readonly TimeSpan Ttl = TimeSpan.FromMinutes(30);
    private readonly ConcurrentDictionary<string, PendingRound> rounds = new();

    public void Save(PendingRound round)
    {
        var now = DateTime.UtcNow;
        foreach (var entry in rounds)
        {
            if (now - entry.Value.CreatedAt > Ttl)
            {
                rounds.TryRemove(entry.Key, out _);
            }
        }
        rounds[round.Id] = round;
    }

    public PendingRound? Peek(string roundId)
    {
        if (!rounds.TryGetValue(roundId, out var round))
        {
            return null;
        }
        if (DateTime.UtcNow - round.CreatedAt > Ttl)
        {
            rounds.TryRemove(roundId, out _);
            return null;
        }
        return round;
    }

    public bool TryTake(string roundId, out PendingRound? round)
    {
        if (!rounds.TryRemove(roundId, out round))
        {
            return false;
        }
        if (DateTime.UtcNow - round.CreatedAt > Ttl)
        {
            round = null;
            return false;
        }
        return true;
    }
}
