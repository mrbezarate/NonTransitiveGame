using NonTransitiveGame.Services;

var builder = WebApplication.CreateBuilder(args);
var port = builder.Configuration["PORT"];
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

builder.Services.AddControllers();
builder.Services.AddSingleton<MoveValidator>();
builder.Services.AddSingleton<RuleJudge>();
builder.Services.AddSingleton<RoundStore>();
builder.Services.AddHttpClient<GeminiClient>();

var app = builder.Build();
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapControllers();
app.Run();
