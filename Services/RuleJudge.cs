namespace NonTransitiveGame.Services;

public sealed class RuleJudge
{
    public string Judge(int playerIndex, int computerIndex, int moveCount)
    {
        if (computerIndex == playerIndex)
        {
            return "Draw";
        }
        var half = (moveCount - 1) / 2;
        var distance = (computerIndex - playerIndex + moveCount) % moveCount;
        return distance <= half ? "Lose" : "Win";
    }

    public List<string> GetBeats(IReadOnlyList<string> moves, int moveIndex)
    {
        var half = (moves.Count - 1) / 2;
        return SliceRing(moves, moveIndex, half + 1, moves.Count - 1);
    }

    public List<string> GetLosesTo(IReadOnlyList<string> moves, int moveIndex)
    {
        var half = (moves.Count - 1) / 2;
        return SliceRing(moves, moveIndex, 1, half);
    }

    private static List<string> SliceRing(IReadOnlyList<string> moves, int startIndex, int fromOffset, int toOffset)
    {
        var result = new List<string>(toOffset - fromOffset + 1);
        for (var offset = fromOffset; offset <= toOffset; offset++)
        {
            result.Add(moves[(startIndex + offset) % moves.Count]);
        }
        return result;
    }
}
