export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ service: "repovault", version: "0.0.1" });
    }
    return new Response("Not implemented", { status: 404 });
  }
};
