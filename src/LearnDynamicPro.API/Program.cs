using System.Text;
using System.Threading.RateLimiting;
using LearnDynamicPro.Application.Features.Admin;
using LearnDynamicPro.Application.Features.Auth;
using LearnDynamicPro.Application.Features.Progress;
using LearnDynamicPro.Application.Features.Student;
using LearnDynamicPro.Application.Features.Tester;
using LearnDynamicPro.Application.Interfaces;
using LearnDynamicPro.Domain.Enums;
using LearnDynamicPro.Infrastructure.Identity;
using LearnDynamicPro.Infrastructure.Persistence;
using LearnDynamicPro.Infrastructure.Persistence.Interceptors;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;
using Serilog;
using Serilog.Formatting.Json;
using LearnDynamicPro.API.Middlewares;

var builder = WebApplication.CreateBuilder(args);

// Configure Serilog
Log.Logger = new LoggerConfiguration()
    .ReadFrom.Configuration(builder.Configuration)
    .Enrich.FromLogContext()
    .WriteTo.Console()
    .WriteTo.File(new JsonFormatter(), "logs/log-.json", rollingInterval: RollingInterval.Day)
    .CreateLogger();

builder.Host.UseSerilog();

// Add services to the container.
builder.Services.AddControllers();

// Register Interceptors
builder.Services.AddScoped<AuditableEntityInterceptor>();

// Configure Database
builder.Services.AddDbContext<AppDbContext>((sp, options) =>
{
    var interceptor = sp.GetRequiredService<AuditableEntityInterceptor>();
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"))
           .AddInterceptors(interceptor);
});
builder.Services.AddScoped<IApplicationDbContext>(provider => provider.GetRequiredService<AppDbContext>());

// Configure JWT Settings
var jwtSettingsSection = builder.Configuration.GetSection(JwtSettings.SectionName);
builder.Services.Configure<JwtSettings>(jwtSettingsSection);
builder.Services.Configure<ErpSsoSettings>(builder.Configuration.GetSection(ErpSsoSettings.SectionName));
var jwtSettings = jwtSettingsSection.Get<JwtSettings>();

// Configure Authentication
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings?.Issuer,
            ValidAudience = jwtSettings?.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings?.Secret ?? string.Empty))
        };
    });

// Configure Authorization Policies
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy => 
        policy.RequireRole(UserRole.Admin.ToString()));
        
    options.AddPolicy("StudentOrAbove", policy => 
        policy.RequireRole(UserRole.Admin.ToString(), UserRole.Student.ToString(), UserRole.Tester.ToString()));
        
    options.AddPolicy("TesterOnly", policy => 
        policy.RequireRole(UserRole.Tester.ToString(), UserRole.Admin.ToString()));
});

// Register Core Infrastructure Services
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
builder.Services.AddSingleton<IPasswordHasher, PasswordHasher>();
builder.Services.AddSingleton<ITokenService, TokenService>();

// Register Repositories
builder.Services.AddScoped(typeof(LearnDynamicPro.Application.Interfaces.Repositories.IGenericRepository<>), typeof(LearnDynamicPro.Infrastructure.Persistence.Repositories.GenericRepository<>));
builder.Services.AddScoped<LearnDynamicPro.Application.Interfaces.Repositories.IUnitOfWork, LearnDynamicPro.Infrastructure.Persistence.Repositories.UnitOfWork>();

// Register Feature Services
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ICompanyService, CompanyService>();
builder.Services.AddScoped<IModuleService, ModuleService>();
builder.Services.AddScoped<IAssignmentService, AssignmentService>();
builder.Services.AddScoped<IStudentService, StudentService>();
builder.Services.AddScoped<IProgressService, ProgressService>();
builder.Services.AddScoped<IProgressAnalyticsService, ProgressAnalyticsService>();
builder.Services.AddScoped<ITesterService, TesterService>();
builder.Services.AddScoped<ILessonAiService, LessonAiService>();
builder.Services.AddSingleton<LearnDynamicPro.Application.Interfaces.IAiJobTracker, LearnDynamicPro.Infrastructure.Services.AiJobTracker>();
builder.Services.AddHttpClient<IWebhookDispatcher, LearnDynamicPro.Infrastructure.Services.WebhookDispatcher>();
builder.Services.AddHttpClient<IPythonAiClient, LearnDynamicPro.Infrastructure.Services.PythonAiClient>();

// Configure Memory Cache
builder.Services.AddMemoryCache();

// Configure Rate Limiting for AI and Student Quiz endpoints
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("AiGenerationLimit", opt =>
    {
        opt.PermitLimit = 10;
        opt.Window = TimeSpan.FromMinutes(1);
        opt.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        opt.QueueLimit = 0;
    });
    options.AddFixedWindowLimiter("QuizInteractionLimit", opt =>
    {
        opt.PermitLimit = 60;
        opt.Window = TimeSpan.FromMinutes(1);
        opt.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        opt.QueueLimit = 0;
    });
});

// Configure Forwarded Headers for reverse-proxy / TLS-termination deployments (Nginx, Cloudflare)
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

// Configure CORS: allow all origins in Development; require explicit Cors:AllowedOrigins in non-Development
var corsAllowedOrigins = (builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>())
    .SelectMany(origin => origin.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
    .Select(origin => origin.TrimEnd('/'))
    .Where(origin => !string.IsNullOrWhiteSpace(origin))
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();

if (corsAllowedOrigins.Length == 0)
{
    var rawCorsOrigins = builder.Configuration["Cors:AllowedOrigins"];
    if (!string.IsNullOrWhiteSpace(rawCorsOrigins))
    {
        corsAllowedOrigins = rawCorsOrigins
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(origin => origin.TrimEnd('/'))
            .Where(origin => !string.IsNullOrWhiteSpace(origin))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();
    }
}

if (!builder.Environment.IsDevelopment() && corsAllowedOrigins.Length == 0)
{
    Log.Warning("Cors:AllowedOrigins is empty in {Environment}; cross-origin CORS requests will be denied.",
        builder.Environment.EnvironmentName);
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngularApp", policy =>
    {
        if (builder.Environment.IsDevelopment())
        {
            policy
                .SetIsOriginAllowed(_ => true)
                .AllowAnyMethod()
                .AllowAnyHeader()
                .AllowCredentials();
        }
        else if (corsAllowedOrigins.Length > 0)
        {
            policy
                .WithOrigins(corsAllowedOrigins)
                .AllowAnyMethod()
                .AllowAnyHeader()
                .AllowCredentials();
        }
    });
});

// Configure Swagger/OpenApi
builder.Services.AddOpenApi();

var app = builder.Build();

// Apply migrations and seed data — retry up to 5 times (defence against slow DB startup)
using (var scope = app.Services.CreateScope())
{
    var services   = scope.ServiceProvider;
    var startLogger = services.GetRequiredService<ILogger<Program>>();

    const int maxRetries = 5;
    const int delaySeconds = 10;

    for (int attempt = 1; attempt <= maxRetries; attempt++)
    {
        try
        {
            await DatabaseSeeder.SeedAsync(services);
            startLogger.LogInformation("✅ Database migration and seeding completed successfully.");
            break;
        }
        catch (Exception ex) when (attempt < maxRetries)
        {
            startLogger.LogWarning(ex,
                "⚠️ Database migration attempt {Attempt}/{Max} failed. Retrying in {Delay}s...",
                attempt, maxRetries, delaySeconds);
            await Task.Delay(TimeSpan.FromSeconds(delaySeconds));
        }
        catch (Exception ex)
        {
            startLogger.LogError(ex,
                "❌ All {Max} migration attempts failed. The application will start but may be unstable.",
                maxRetries);
        }
    }
}

// Configure the HTTP request pipeline.
app.UseCors("AllowAngularApp");
app.UseForwardedHeaders();

app.UseMiddleware<GlobalExceptionHandlerMiddleware>();
app.UseMiddleware<LogContextEnrichmentMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}
else if (builder.Configuration.GetValue("UseHttpsRedirection", false))
{
    app.UseHttpsRedirection();
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapMethods("/", new[] { "GET", "HEAD" }, () => Results.Ok(new { status = "ok", service = "LearnDynamicPro.API" }))
    .AllowAnonymous();
app.MapMethods("/api/health", new[] { "GET", "HEAD" }, () => Results.Ok(new { status = "ok", service = "LearnDynamicPro.API" }))
    .AllowAnonymous();
app.MapFallbackToFile("index.html");

app.Run();
// Cache bust 2
