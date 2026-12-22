using System.Net.Http.Json;
using System.Text;
using System.Text.Json;

namespace NonTransitiveGame.Services;

public sealed class GeminiClient(HttpClient httpClient, IConfiguration configuration, RuleJudge ruleJudge)
{
    public async Task<string> AskAsync(IReadOnlyList<string> moves, string question, CancellationToken cancellationToken = default)
    {
        var apiKey = configuration["GEMINI_API_KEY"] ?? configuration["GeminiApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            throw new InvalidOperationException("Assistant API key is not configured on the server.");
        }

        var model = configuration["GEMINI_MODEL"];
        if (string.IsNullOrWhiteSpace(model))
        {
            model = "gemini-3.5-flash-lite";
        }

        var payload = new
        {
            model,
            store = false,
            system_instruction = BuildInstructions(moves),
            input = question
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, "https://generativelanguage.googleapis.com/v1beta/interactions");
        request.Headers.Add("x-goog-api-key", apiKey);
        request.Content = JsonContent.Create(payload);

        using var response = await httpClient.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            throw new HttpRequestException($"Gemini API returned {(int)response.StatusCode}.", null, response.StatusCode);
        }

        return ExtractAnswer(body);
    }

    private static string ExtractAnswer(string responseBody)
    {
        using var document = JsonDocument.Parse(responseBody);
        if (!document.RootElement.TryGetProperty("steps", out var steps) || steps.ValueKind != JsonValueKind.Array)
        {
            return "No answer received from the assistant.";
        }

        var parts = new List<string>();
        foreach (var step in steps.EnumerateArray())
        {
            if (!step.TryGetProperty("type", out var stepType) || stepType.GetString() != "model_output")
            {
                continue;
            }
            if (!step.TryGetProperty("content", out var content) || content.ValueKind != JsonValueKind.Array)
            {
                continue;
            }
            foreach (var item in content.EnumerateArray())
            {
                if (item.TryGetProperty("type", out var itemType)
                    && itemType.GetString() == "text"
                    && item.TryGetProperty("text", out var textProp))
                {
                    var text = textProp.GetString();
                    if (!string.IsNullOrWhiteSpace(text))
                    {
                        parts.Add(text.Trim());
                    }
                }
            }
        }

        var answer = string.Join("\n", parts).Trim();
        return string.IsNullOrEmpty(answer) ? "No answer received from the assistant." : answer;
    }

    private string BuildInstructions(IReadOnlyList<string> moves)
    {
        var count = moves.Count;
        var half = (count - 1) / 2;
        var sb = new StringBuilder();
        sb.AppendLine("You are the rules and strategy assistant for a non-transitive cyclic rock-paper-scissors game.");
        sb.AppendLine($"Active moves ({count}) in ring order: {string.Join(", ", moves)}.");
        sb.AppendLine($"Each move beats {half} moves and loses to {half} moves.");
        sb.AppendLine("Matchup table:");
        for (var i = 0; i < count; i++)
        {
            var beats = ruleJudge.GetBeats(moves, i);
            var losesTo = ruleJudge.GetLosesTo(moves, i);
            sb.AppendLine($"{i + 1}. {moves[i]}: beats [{string.Join(", ", beats)}] | loses to [{string.Join(", ", losesTo)}]");
        }
        sb.AppendLine($"Against a uniform random computer committed via HMAC-SHA256, every move has win {half}/{count}, lose {half}/{count}, draw 1/{count}. Optimal strategy is uniform random.");
        sb.AppendLine("Answer in 1 to 4 plain sentences using only the active move list.");
        return sb.ToString();
    }
}
