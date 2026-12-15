import React from "react";
import { createRoot } from "react-dom/client";
import { Nav } from "@/components/Nav";
import { CommandMenu } from "@/components/CommandMenu";
import { RewardLayer } from "@/components/RewardLayer";
import { curriculum } from "@/lib/curriculum";
import { path } from "./routing";
import Home from "@/app/page";
import Gaming from "@/app/gaming/page";
import Problems from "@/app/practice/page";
import Studio from "@/app/practice/[id]/page";
import Learn from "@/app/learn/page";
import Cpp from "@/app/learn/cpp/page";
import CppLesson from "@/app/learn/cpp/[id]/page";
import Dsa from "@/app/learn/dsa/[topic]/page";
import DsaLesson from "@/app/learn/dsa/[topic]/[problem]/page";
import Classroom from "@/app/learn/classroom/page";
import ClassLesson from "@/app/learn/classroom/[id]/page";
import Progress from "@/app/progress/page";
import Core from "@/app/core/page";
import Hr from "@/app/hr/page";
import Tcs from "@/app/tcs/page";
const byPath = {
  "/": Home,
  "/gaming": Gaming,
  "/practice": Problems,
  "/learn": Learn,
  "/learn/cpp": Cpp,
  "/learn/classroom": Classroom,
  "/progress": Progress,
  "/core": Core,
  "/hr": Hr,
  "/tcs": Tcs,
};
const titles = new Map(curriculum.topics.map((t) => [t.id, t.title]));
const rows = Object.values(curriculum.problems).map(({ id, title, difficulty, topic }) => ({
  id,
  title,
  difficulty,
  topic,
  topicTitle: titles.get(topic),
}));
const unavailable =
  "This private preview runs in your browser. Compilation, AI, cloud voices and account services need the full server.";
window.fetch = async (url) => {
  if (url === "/api/problems") return new Response(JSON.stringify(rows));
  return new Response(
    JSON.stringify({
      verdict: "Preview only",
      message: unavailable,
      passed: false,
      error: unavailable,
      details: [],
      total: 0,
      passedCount: 0,
    }),
    { status: 503, headers: { "Content-Type": "application/json" } },
  );
};
const root = createRoot(document.getElementById("root"));
async function show() {
  const route = path(),
    [page, query] = route.split("?"),
    parts = page.split("/");
  let content;
  try {
    const props = {
      searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(query))),
      params: Promise.resolve({ id: parts.at(-1), topic: parts[3], problem: parts[4] }),
    };
    const AsyncPage =
      page === "/practice"
        ? Problems
        : page.startsWith("/practice/")
          ? Studio
          : page.startsWith("/learn/cpp/")
            ? CppLesson
            : page.startsWith("/learn/classroom/")
              ? ClassLesson
              : page.startsWith("/learn/dsa/")
                ? parts[4]
                  ? DsaLesson
                  : Dsa
                : null;
    const Page = byPath[page];
    if (AsyncPage) content = await AsyncPage(props);
    else if (Page) content = <Page />;
  } catch (e) {
    console.warn(e);
  }
  if (!content)
    content = (
      <section className="card mx-auto mt-10 max-w-xl p-6">
        <h1 className="text-2xl">CodeMentor preview</h1>
        <p className="my-4">{unavailable}</p>
        <a href="#/gaming" className="btn btn-primary">
          Gaming Lab
        </a>{" "}
        <a href="#/practice" className="btn">
          Browse problems
        </a>
      </section>
    );
  if (path() !== route) return;
  document.title =
    (page === "/gaming"
      ? "Gaming Lab"
      : page === "/practice/smooth-streak"
        ? "Longest Smooth Streak"
        : "CodeMentor") + " · CodeMentor C++";
  root.render(
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <Nav />
      <main key={route} className="px-3 py-3">
        {content}
      </main>
      <CommandMenu />
      <RewardLayer />
      {page !== "/gaming" && <footer className="mx-auto max-w-6xl px-4 py-5 text-xs text-[var(--muted)]">{unavailable}</footer>}
    </div>,
  );
  window.scrollTo(0, 0);
}
addEventListener("hashchange", show);
show();
