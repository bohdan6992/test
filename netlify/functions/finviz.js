// Netlify Function: fetch & parse FINVIZ for a given ticker
import * as cheerio from "cheerio";

export async function handler(event) {
  const symbol = (event.queryStringParameters.symbol || "AAPL").toUpperCase();
  const url = `https://finviz.com/quote.ashx?t=${encodeURIComponent(symbol)}`;

  try {
    const r = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        "Referer": "https://finviz.com/"
      }
    });
    if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
    const html = await r.text();
    const $ = cheerio.load(html);

    const cells = $("table.snapshot-table2 td").toArray().map(td => $(td).text().trim());
    const fields = {};
    for (let i = 0; i < cells.length - 1; i += 2) {
      const key = cells[i].replace(/\s+/g, " ");
      const val = cells[i + 1];
      if (key) fields[key] = val;
    }

    const price =
      fields["Price"] ||
      $("b#quote-price").text().trim() ||
      $("td.snapshot-td2:contains('Price')").next().text().trim() ||
      null;

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "s-maxage=120, stale-while-revalidate=600"
      },
      body: JSON.stringify({
        ok: true,
        symbol,
        source: url,
        fetched_at: new Date().toISOString(),
        price,
        fields
      })
    };
  } catch (e) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ ok: false, error: String(e), symbol })
    };
  }
}