namespace NonTransitiveGame.Services;

public sealed class MoveValidator
{
    public bool TryNormalize(IReadOnlyList<string>? rawMoves, out List<string> moves, out string? error)
    {
        moves = [];
        if (rawMoves is null || rawMoves.Count < 3)
        {
            error = "At least 3 moves are required.";
            return false;
        }
        if (rawMoves.Count % 2 == 0)
        {
            error = "Move count must be an odd number.";
            return false;
        }
        if (rawMoves.Count > 51)
        {
            error = "Maximum 51 moves allowed.";
            return false;
        }

        var normalized = new List<string>(rawMoves.Count);
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var raw in rawMoves)
        {
            if (string.IsNullOrWhiteSpace(raw))
            {
                error = "Move names cannot be empty.";
                return false;
            }
            var trimmed = raw.Trim();
            if (trimmed.Length > 40)
            {
                error = "Move name is too long.";
                return false;
            }
            if (!seen.Add(trimmed))
            {
                error = "Move names must be unique.";
                return false;
            }
            normalized.Add(trimmed);
        }

        moves = normalized;
        error = null;
        return true;
    }
}
