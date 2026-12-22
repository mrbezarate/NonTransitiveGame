using System.Security.Cryptography;
using System.Text;

namespace NonTransitiveGame.Services;

public static class HmacProof
{
    public static byte[] GenerateKey() => RandomNumberGenerator.GetBytes(32);

    public static string ComputeHex(byte[] key, string move) =>
        Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(move)));
}
