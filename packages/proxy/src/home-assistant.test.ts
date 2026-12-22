import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createVault, defaultRedactionOptions } from "@removemyid/core";
import { createProxy } from "./server";
import { pseudonymizeRequest } from "./transform";

const TERMS = ["Noa", "Dana Levi", "נועה"];
const rewrite = (body: unknown) => pseudonymizeRequest(body, createVault({ alwaysRedact: TERMS }));

describe("tool history", () => {
  it.each([
    ["Anthropic tool_use", { messages: [{ role: "assistant", content: [{ type: "tool_use", id: "t1", name: "call", input: { entity_id: ["light.noa_lamp"] } }] }] }],
    ["Gemini functionCall", { contents: [{ parts: [{ functionCall: { name: "call", args: { entity_id: "light.noa_lamp" } } }] }] }],
    ["Gemini functionResponse", { contents: [{ parts: [{ functionResponse: { name: "call", response: { result: { who: "Noa" } } } }] }] }],
    ["OpenAI Responses output", { input: [{ type: "function_call_output", call_id: "c1", output: "light.noa_lamp is on" }] }],
    ["OpenAI arguments", { messages: [{ role: "assistant", tool_calls: [{ function: { name: "f", arguments: '{"entity_id":"light.noa_lamp"}' } }] }] }],
    ["escaped Hebrew JSON", { messages: [{ role: "tool", content: '{"name": "\\u05e0\\u05d5\\u05e2\\u05d4"}' }] }],
  ])("%s is hidden", (_, body) => {
    const out = JSON.stringify(rewrite(body).body);
    expect(out).toMatch(/term_1/i);
    expect(out).not.toMatch(/noa|נועה|05e0/i);
  });

  it("keeps ids, names and roles", () => {
    const { body } = rewrite({ input: [{ role: "user", content: "hi" }, { type: "function_call_output", call_id: "noa", output: "ok" }] });
    expect(body).toEqual({ input: [{ role: "user", content: "hi" }, { type: "function_call_output", call_id: "noa", output: "ok" }] });
  });
});

describe("attachments", () => {
  it.each([
    ["OpenAI image", { type: "image_url", image_url: { url: "https://x/y.png" } }],
    ["OpenAI file", { type: "file", file: { filename: "a.pdf", file_data: "AAAA" } }],
    ["Responses image", { type: "input_image", image_url: "data:image/png;base64,AA" }],
    ["Anthropic PDF", { type: "document", source: { type: "base64", media_type: "application/pdf", data: "AAAA" } }],
    ["Gemini inline data", { inline_data: { mime_type: "image/png", data: "AAAA" } }],
  ])("counts one %s and leaves it alone", (_, part) => {
    const input = { messages: [{ role: "user", content: [{ type: "text", text: "Look" }, part] }] };
    const { body, stats } = rewrite(input);
    expect(stats.attachments).toBe(1);
    expect(body).toEqual(input);
  });

  it("hides names in a plain-text document instead of counting it", () => {
    const { body, stats } = rewrite({
      messages: [{ role: "user", content: [{ type: "document", source: { type: "text", media_type: "text/plain", data: "About Noa" } }] }],
    });
    expect(stats.attachments).toBe(0);
    expect(JSON.stringify(body)).toContain('"data":"About [TERM_1]"');
  });
});

describe("a device command through the proxy", () => {
  let upstream: Server;
  const proxies: Server[] = [];
  let seen = "";
  let hits = 0;

  const start = async (blockAttachments: boolean) => {
    const proxy = createProxy({
      port: 0, host: "127.0.0.1", upstream: `http://127.0.0.1:${(upstream.address() as AddressInfo).port}`,
      alwaysRedact: TERMS, neverRedact: [], options: defaultRedactionOptions(), logStats: false, blockAttachments,
    });
    await new Promise<void>((r) => proxy.listen(0, "127.0.0.1", r));
    proxies.push(proxy);
    return `http://127.0.0.1:${(proxy.address() as AddressInfo).port}`;
  };

  beforeAll(async () => {
    // A stand-in model that switches the first light it was told about.
    upstream = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      seen = Buffer.concat(chunks).toString("utf8");
      hits += 1;
      const args = JSON.stringify({ entity_id: /light\.\w+/.exec(seen)?.[0] });
      const stream = seen.includes('"stream":true');
      const call = (text: string) => ({ tool_calls: [{ index: 0, id: "c", type: "function", function: { name: "turn_on", arguments: text } }] });
      if (!stream) {
        res.writeHead(200, { "content-type": "application/json" });
        return res.end(JSON.stringify({ object: "chat.completion", choices: [{ index: 0, message: call(args) }] }));
      }
      res.writeHead(200, { "content-type": "text/event-stream" });
      const chunk = (delta: object, finish_reason: string | null = null) =>
        res.write(`data: ${JSON.stringify({ object: "chat.completion.chunk", choices: [{ index: 0, delta, finish_reason }] })}\n\n`);
      for (const ch of args) chunk(call(ch));
      chunk({}, "tool_calls");
      res.end("data: [DONE]\n\n");
    });
    await new Promise<void>((r) => upstream.listen(0, "127.0.0.1", r));
  });
  afterAll(() => [upstream, ...proxies].forEach((s) => s.close()));

  const ask = (url: string, content: unknown, extra: object = {}, type = "application/json") =>
    fetch(`${url}/v1/chat/completions`, { method: "POST", headers: { "content-type": type }, body: JSON.stringify({ messages: [{ role: "user", content }], ...extra }) });

  it("never sends the name, and switches the real device", async () => {
    const url = await start(false);
    const prompt = "light.noa_lamp,Noa's lamp,off\nTurn on Noa's lamp";
    const body = (await (await ask(url, prompt)).json()) as any;
    expect(seen).not.toMatch(/noa/i);
    expect(JSON.parse(body.choices[0].message.tool_calls[0].function.arguments)).toEqual({ entity_id: "light.noa_lamp" });

    const sse = await (await ask(url, prompt, { stream: true })).text();
    const args = sse.split("\n\n").filter((e) => e.startsWith("data: {"))
      .map((e) => JSON.parse(e.slice(6)).choices[0].delta.tool_calls?.[0].function.arguments ?? "").join("");
    expect(JSON.parse(args)).toEqual({ entity_id: "light.noa_lamp" });
  });

  it("hides names whatever the content type says", async () => {
    await ask(await start(false), "Is Noa home?", {}, "text/plain");
    expect(seen).toContain("Is [TERM_1] home?");
  });

  it("sends files by default, and refuses them when told to", async () => {
    const image = [{ type: "image_url", image_url: { url: "data:image/png;base64,AA" } }];
    const form = new FormData();
    form.append("file", new Blob(["hello"]), "a.txt");
    const upload = (url: string) => fetch(`${url}/v1/files`, { method: "POST", body: form });

    const open = await start(false);
    expect((await ask(open, image)).status).toBe(200);
    expect((await upload(open)).status).toBe(200);

    const strict = await start(true);
    const before = hits;
    const res = await ask(strict, image);
    expect(res.status).toBe(403);
    expect(((await res.json()) as any).error.type).toBe("attachments_blocked");
    expect((await upload(strict)).status).toBe(403);
    expect(hits).toBe(before);
    expect((await ask(strict, "Just text")).status).toBe(200);
  });
});
