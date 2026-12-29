/** 402index.io domain verification for x402-commerce-storefront.vercel.app.
 * Claim initiated 2026-12-29 by Project Zero operator agent. Served at
 * /.well-known/402index-verify.txt via the vercel.json rewrite. Content is
 * the SHA-256 verification hash provided by 402index.io — nothing else. */
export default function handler(req, res) {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.statusCode = 200;
  res.end("e1489c13cfd04970b23edec693fc7d4a8de0bfdfeb21d67fb5c64046b98be8fb\n");
}
