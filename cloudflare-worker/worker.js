export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    if (url.pathname !== "/search") {
      return new Response(JSON.stringify({ error: "Usa /search?q=..." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const q = (url.searchParams.get("q") || "").trim();
    if (!q) {
      return new Response(JSON.stringify({ error: "Parametro q mancante" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      const searchRes = await fetch(
        `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=6`,
        {
          headers: {
            Accept: "application/json",
            "X-Subscription-Token": env.BRAVE_API_KEY,
          },
        }
      );

      let results = [];
      if (searchRes.ok) {
        const searchJson = await searchRes.json();
        const webResults = searchJson?.web?.results || [];
        results = webResults.slice(0, 6).map((r) => ({
          title: r.title || r.url,
          url: r.url,
          snippet: r.description || "",
          image: r.thumbnail?.src || "",
          source: r.meta_url?.hostname || new URL(r.url).hostname,
        }));
      }

      const contextText = results
        .map((r, i) => `${i + 1}. ${r.title} (${r.source}): ${r.snippet}`)
        .join("\n");

      const prompt = `Scrivi un riassunto chiaro e conciso in italiano (massimo 5-6 righe) su "${q}" basandoti su questi risultati web:\n${contextText}`;

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      let summary = "Riassunto non disponibile al momento.";
      if (geminiRes.ok) {
        const geminiJson = await geminiRes.json();
        summary =
          geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || summary;
      }

      return new Response(JSON.stringify({ query: q, summary, results }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message || "Errore interno" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  },
};
