using System.Runtime.InteropServices.JavaScript;
using System.Text.Json;
using FortniteReplayReader;
using FortniteReplayReader.Models;
using Unreal.Core.Models.Enums;

namespace ReplayWasm;

public static class Program
{
    public static void Main() { }
}

public static partial class ReplayExports
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    [JSExport]
    public static string ParseReplay(byte[] bytes)
    {
        if (bytes is null || bytes.Length < 64)
            throw new ArgumentException("This file is too small to be a Fortnite replay.");
        if (bytes.Length > 512 * 1024 * 1024)
            throw new ArgumentException("Replay files larger than 512 MB are not supported.");

        using var stream = new MemoryStream(bytes, writable: false);
        var reader = new ReplayReader(parseMode: ParseMode.Full);
        var replay = reader.ReadReplay(stream);

        var players = (replay.PlayerData ?? Enumerable.Empty<PlayerData>())
            .Select(player => new
            {
                name = player.PlayerName ?? player.PlayerNameCustomOverride ?? player.StreamerModeName ?? player.PlayerId ?? "Unknown player",
                epicId = player.PlayerId ?? player.Id?.ToString(),
                placement = player.Placement,
                kills = player.Kills ?? 0,
                points = (player.Locations ?? new List<PlayerMovement>())
                    .Select(location =>
                    {
                        var movement = location.ReplicatedMovement;
                        if (movement is null) return null;
                        var position = movement.Value.Location;
                        return new
                        {
                            x = position.X,
                            y = position.Y,
                            time = location.ReplicatedWorldTimeSecondsDouble
                                ?? location.ReplicatedWorldTimeSeconds
                                ?? location.LastUpdateTime
                                ?? 0
                        };
                    })
                    .Where(point => point is not null)
                    .ToArray()
            })
            .ToArray();

        var zones = (replay.MapData?.SafeZones ?? new List<SafeZone>())
            .Select(zone =>
            {
                var center = zone.NextCenter ?? zone.LastCenter;
                return new
                {
                    center = center is null ? null : new { x = center.X, y = center.Y },
                    radius = zone.NextRadius > 0 ? zone.NextRadius : zone.Radius,
                    startShrink = zone.StartShrinkTime,
                    endShrink = zone.FinishShrinkTime
                };
            })
            .Where(zone => zone.center is not null)
            .ToArray();

        var result = new
        {
            info = new
            {
                friendlyName = replay.Info?.FriendlyName,
                timestamp = replay.Info?.Timestamp,
                durationMs = replay.Info?.LengthInMs,
                networkVersion = replay.Info?.NetworkVersion,
                branch = replay.Header?.Branch
            },
            players,
            zones,
            counts = new
            {
                players = players.Length,
                zones = zones.Length,
                events = replay.KillFeed?.Count ?? 0
            }
        };

        return JsonSerializer.Serialize(result, JsonOptions);
    }
}