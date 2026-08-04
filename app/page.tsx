"use client";

import { FormEvent, useEffect, useState } from "react";

type Link = {
  id: number;
  originalUrl: string;
  alias: string;
  expiresAt: string | null;
  _count: {
    clicks: number;
  };
};

export default function Home() {
  const [originalUrl, setOriginalUrl] = useState("");
  const [alias, setAlias] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [links, setLinks] = useState<Link[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadLinks() {
    const response = await fetch("/api/links");
    const data = await response.json();
    setLinks(data);
  }

  useEffect(() => {
    loadLinks();
  }, []);

  async function createLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const response = await fetch("/api/links", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        originalUrl,
        alias: alias || undefined,
        expiresAt: expiresAt || undefined,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      setMessage(data.error);
      setLoading(false);
      return;
    }

    const shortUrl = `${window.location.origin}/${data.alias}`;

    setMessage(`Created: ${shortUrl}`);
    setOriginalUrl("");
    setAlias("");
    setExpiresAt("");
    setLoading(false);
    await loadLinks();
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-16">
      <h1 className="text-4xl font-bold">LinkPulse</h1>
      <p className="mt-2 text-gray-600">
        Create short links and monitor their performance.
      </p>

      <form
        onSubmit={createLink}
        className="mt-10 space-y-4 rounded-2xl border p-6 shadow-sm"
      >
        <input
          type="url"
          aria-label="URL to shorten"
          placeholder="https://example.com/long-address"
          value={originalUrl}
          onChange={(event) => setOriginalUrl(event.target.value)}
          required
          className="w-full rounded-lg border p-3"
        />

        <input
          type="text"
          placeholder="Custom alias (optional)"
          value={alias}
          onChange={(event) => setAlias(event.target.value)}
          className="w-full rounded-lg border p-3"
        />

        <label className="block text-sm text-gray-600">
          Expiration date (optional)
        </label>

        <input
          type="datetime-local"
          value={expiresAt}
          onChange={(event) => setExpiresAt(event.target.value)}
          className="w-full rounded-lg border p-3"
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-black px-5 py-3 text-white disabled:opacity-50"
        >
          {loading ? "Creating..." : "Shorten URL"}
        </button>

        {message && <p className="text-sm">{message}</p>}
      </form>

      <section className="mt-12">
        <h2 className="text-2xl font-semibold">Your links</h2>

        <div className="mt-4 space-y-4">
          {links.map((link) => (
            <article
              key={link.id}
              className="rounded-xl border p-5"
            >
              <a
                href={`/${link.alias}`}
                target="_blank"
                className="font-semibold text-blue-600"
              >
                {window.location.origin}/{link.alias}
              </a>

              <p className="mt-2 truncate text-sm text-gray-600">
                {link.originalUrl}
              </p>

              <p className="mt-2 text-sm">
                {link._count.clicks} clicks
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}