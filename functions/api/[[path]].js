
export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "");

  if (request.method !== "GET" || path !== "products") {
    return json({ ok: false, message: "Not found" }, 404);
  }

  if (!env.GAS_URL || !env.API_SECRET) {
    return json({ ok: false, message: "API not configured" }, 503);
  }

  try {
    const gasUrl = new URL(env.GAS_URL);
    gasUrl.searchParams.set("action", "products");
    gasUrl.searchParams.set("key", env.API_SECRET);

    const upstream = await fetch(gasUrl.toString());

    const text = await upstream.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return json({ ok: false, message: "Invalid response from database" }, 502);
    }

    return json(data, upstream.ok ? 200 : 502);

  } catch (error) {
    return json({ ok: false, message: "Database connection failed" }, 502);
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
