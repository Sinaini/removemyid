import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createVault, defaultRedactionOptions } from "@removemyid/core";
import { createProxy } from "./server";
import { pseudonymizeRequest } from "./transform";
import { createSseRestorer } from "./sse";
import type { ProxyConfig } from "./config";

describe("pseudonymizeRequest", () => {
  it("rewrites message text but not roles, models or types", () => {
    const vault = createVault();
    const { body, stats } = pseudonymizeRequest(
      {
        model: "gpt-x",
        messages: [
          { role: "system", content: "You help dana@example.com." },
          { role: "user", content: [{ type: "text", text: "Call +1 (415) 555-2671" }] },
        ],
      },
      vault
    );
    const b = body as any;
    expect(b.model).toBe("gpt-x");
    expect(b.messages[0].role).toBe("system");
    expect(b.messages[0].content).toBe("You help [EMAIL_1].");
    expect(b.messages[1].content[0].type).toBe("text");
    expect(b.messages[1].content[0].text).toBe("Call [PHONE_1]");
    expect(stats.replaced).toBe(2);
  });

  it("gives the same token for the same value on every turn", () => {
    const history = {
      messages: [
        { role: "user", content: "My email is dana@example.com" },
        { role: "assistant", content: "Noted." },
        { role: "user", content: "Again, dana@example.com, plus bob@example.org" },
      ],
    };
    const b = pseudonymizeRequest(history, createVault()).body as any;
    expect(b.messages[0].content).toContain("[EMAIL_1]");
    expect(b.messages[2].content).toBe("Again, [EMAIL_1], plus [EMAIL_2]");
  });

  it("leaves image payloads alone", () => {
    const data = "data:image/png;base64,ZGFuYUBleGFtcGxlLmNvbQ==";
    const b = pseudonymizeRequest(
      { messages: [{ role: "user", content: [{ type: "image_url", image_url: { url: data } }] }] },
      createVault()
    ).body as any;
    expect(b.messages[0].content[0].image_url.url).toBe(data);
  });
});

describe("createSseRestorer", () => {
  const vaultWith = (text: string) => {
    const vault = createVault();
    vault.pseudonymize(text);
    return vault;
  };

  const collectOpenAIText = (out: string) =>
    out
      .split("\n\n")
      .filter((e) => e.startsWith("data: {"))
      .map((e) => JSON.parse(e.slice(6)).choices[0].delta.content ?? "")
      .join("");

  it("restores an OpenAI chat stream with a token split across chunks", () => {
    const sse = createSseRestorer(vaultWith("dana@example.com"));
    const chunk = (content: string, finish: string | null = null) =>
      `data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", choices: [{ index: 0, delta: { content }, finish_reason: finish }] })}\n\n`;
    let out = "";
    out += sse.push(chunk("Mail [EMA"));
    out += sse.push(chunk("IL_1"));
    out += sse.push(chunk("] now"));
    out += sse.push(chunk("", "stop"));
    out += sse.push("data: [DONE]\n\n");
    out += sse.end();
    expect(collectOpenAIText(out)).toBe("Mail dana@example.com now");
    expect(out.trim().endsWith("data: [DONE]")).toBe(true);
  });

  it("handles an SSE event split across network reads", () => {
    const sse = createSseRestorer(vaultWith("dana@example.com"));
    const event = `data: ${JSON.stringify({ object: "chat.completion.chunk", choices: [{ index: 0, delta: { content: "[EMAIL_1]" }, finish_reason: "stop" }] })}\n\n`;
    const out = sse.push(event.slice(0, 20)) + sse.push(event.slice(20)) + sse.end();
    expect(collectOpenAIText(out)).toBe("dana@example.com");
  });

  it("restores an Anthropic stream and flushes before content_block_stop", () => {
    const sse = createSseRestorer(vaultWith("dana@example.com"));
    const ev = (type: string, data: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
    let out = "";
    out += sse.push(ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: "Hi EMAIL" } }));
    out += sse.push(ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: "_1" } }));
    out += sse.push(ev("content_block_stop", { index: 0 }));
    out += sse.end();
    const events = out.split("\n\n").filter(Boolean);
    const text = events
      .map((e) => JSON.parse(e.split("\ndata: ")[1]))
      .filter((d) => d.type === "content_block_delta")
      .map((d) => d.delta.text)
      .join("");
    expect(text).toBe("Hi dana@example.com");
    expect(events.at(-1)).toContain("content_block_stop");
  });
});

describe("proxy end to end", () => {
  let upstream: Server;
  let proxy: Server;
  let proxyUrl = "";
  let lastSeenByUpstream = "";

  beforeAll(async () => {
    upstream = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      lastSeenByUpstream = Buffer.concat(chunks).toString("utf8");
      const body = JSON.parse(lastSeenByUpstream);
      const userText: string = body.messages.at(-1).content;
      if (body.stream) {
        res.writeHead(200, { "content-type": "text/event-stream" });
        for (const piece of [`Echo: ${userText.slice(0, 9)}`, userText.slice(9)]) {
          res.write(`data: ${JSON.stringify({ object: "chat.completion.chunk", choices: [{ index: 0, delta: { content: piece }, finish_reason: null }] })}\n\n`);
        }
        res.write(`data: ${JSON.stringify({ object: "chat.completion.chunk", choices: [{ index: 0, delta: {}, finish_reason: "stop" }] })}\n\n`);
        res.end("data: [DONE]\n\n");
        return;
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ object: "chat.completion", choices: [{ index: 0, message: { role: "assistant", content: `Echo: ${userText}` } }] }));
    });
    await new Promise<void>((r) => upstream.listen(0, "127.0.0.1", r));
    const config: ProxyConfig = {
      port: 0,
      host: "127.0.0.1",
      upstream: `http://127.0.0.1:${(upstream.address() as AddressInfo).port}`,
      alwaysRedact: ["Project Falcon"],
      neverRedact: [],
      options: defaultRedactionOptions(),
      logStats: false,
      blockAttachments: false,
    };
    proxy = createProxy(config);
    await new Promise<void>((r) => proxy.listen(0, "127.0.0.1", r));
    proxyUrl = `http://127.0.0.1:${(proxy.address() as AddressInfo).port}`;
  });

  afterAll(() => {
    proxy.close();
    upstream.close();
  });

  const post = (stream: boolean) =>
    fetch(`${proxyUrl}/v1/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer test" },
      body: JSON.stringify({ model: "m", stream, messages: [{ role: "user", content: "Project Falcon: dana@example.com" }] }),
    });

  it("never sends the original values upstream, and restores them in JSON responses", async () => {
    const res = await post(false);
    const body = (await res.json()) as any;
    expect(lastSeenByUpstream).not.toContain("dana@example.com");
    expect(lastSeenByUpstream).not.toContain("Project Falcon");
    expect(lastSeenByUpstream).toContain("[TERM_1]: [EMAIL_1]");
    expect(body.choices[0].message.content).toBe("Echo: Project Falcon: dana@example.com");
  });

  it("restores streamed responses", async () => {
    const res = await post(true);
    const text = await res.text();
    const content = text
      .split("\n\n")
      .filter((e) => e.startsWith("data: {"))
      .map((e) => JSON.parse(e.slice(6)).choices[0].delta.content ?? "")
      .join("");
    expect(content).toBe("Echo: Project Falcon: dana@example.com");
  });
});
