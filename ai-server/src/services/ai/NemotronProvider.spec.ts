import { describe, expect, it } from "vitest";
import { config } from "../../config/env.js";
import { NemotronProvider } from "./NemotronProvider.js";

/** A fake host: each request streams the next list of answer pieces (with some thinking first). */
function fakeClient(answers: string[][]) {
  const asked: { reasoning_effort?: string }[] = [];
  const client = {
    chat: {
      completions: {
        create: async (body: { reasoning_effort?: string }) => {
          asked.push(body);
          const pieces = answers[asked.length - 1] ?? [];
          return (async function* () {
            yield { choices: [{ delta: { reasoning_content: "thinking…" } }] };
            for (const content of pieces) yield { choices: [{ delta: { content } }] };
            yield { choices: [{ delta: {}, finish_reason: pieces.length ? "stop" : "length" }] };
          })();
        },
      },
    },
  };
  return { client: client as never, asked };
}

async function collect(stream: AsyncIterable<string>) {
  let out = "";
  for await (const text of stream) out += text;
  return out;
}

describe("NemotronProvider.stream: an answer that is only blank lines", () => {
  it("asks again with thinking off instead of passing on an empty document", async () => {
    const { client, asked } = fakeClient([["\n", "\n\n"], ["## Paper Details\n\nForm 3"]]);
    const writer = new NemotronProvider(config, client);
    const out = await collect(writer.stream({ system: "s", user: "u", job: "assessment" }));
    expect(out.trim().endsWith("Form 3")).toBe(true);
    expect(asked).toHaveLength(2);
  });

  it("fails (so the next host is tried) when the second try is blank too", async () => {
    const { client } = fakeClient([["  \n"], ["\n"]]);
    const writer = new NemotronProvider(config, client);
    await expect(collect(writer.stream({ system: "s", user: "u", job: "assessment" }))).rejects.toMatchObject({ code: "empty_answer" });
  });

  it("passes a real answer straight through", async () => {
    const { client, asked } = fakeClient([["\n", "## Notes", "\n\nText"]]);
    const writer = new NemotronProvider(config, client);
    expect(await collect(writer.stream({ system: "s", user: "u", job: "learnerNotes" }))).toBe("\n## Notes\n\nText");
    expect(asked).toHaveLength(1);
  });
});
