import { useState } from "react";
import { schedule, diff, shift, stats, streak } from "./learning";
import { Select } from "./forms";
import { GoalPicker } from "./records";
import type { W } from "./useWorkspace";
export function Analytics({
  w,
  goal = "",
  compact = false,
}: {
  w: W;
  goal?: string;
  compact?: boolean;
}) {
  const { day, d } = w,
    [id, set] = useState(goal),
    [platform, provider] = useState("All platforms"),
    [period, choose] = useState(compact ? "7" : "30"),
    [from, start] = useState(shift(day, -29)),
    [to, end] = useState(day);
  const goals = d.goals.filter(
      (g) =>
        (!id || g.id === id) &&
        (platform === "All platforms" || g.provider === platform),
    ),
    entries = d.entries.filter(
      (e) =>
        (!id && platform === "All platforms") ||
        goals.some((g) => g.id === e.goal),
    );
  const completed = goals.flatMap((g) => stats(g).leaves.filter((x) => x.done)),
    dates = completed
      .map((x) => x.completedAt)
      .filter(Boolean)
      .concat(
        entries
          .filter(
            (e) =>
              e.kind === "Activity" && e.title.startsWith("Weekly check-in"),
          )
          .map((e) => e.date)
          .filter(Boolean),
      );
  const sessions = entries.filter((e) => e.kind === "Session"),
    plans = entries.filter((e) => e.kind === "Study Planner");
  const active = dates.concat(sessions.map((e) => e.date)),
    run = streak(active, day);
  const first =
      period === "Custom"
        ? from
        : period === "Year"
          ? day.slice(0, 4) + "-01"
          : period === "All"
            ? [day, ...active, ...plans.map((e) => e.date)]
                .filter(Boolean)
                .sort()[0]
            : shift(day, 1 - Number(period)),
    last = period === "Custom" ? to : day;
  const within = (t: string) => t >= first && t <= last;
  const totals = new Map<
    string,
    { planned: number; actual: number; count: number }
  >();
  function at(date: string) {
    if (!totals.has(date))
      totals.set(date, { planned: 0, actual: 0, count: 0 });
    return totals.get(date)!;
  }
  sessions.forEach((e) => (at(e.date).actual += e.minutes));
  plans.forEach((e) => (at(e.date).planned += e.minutes));
  dates.forEach((t) => at(t).count++);
  const len = diff(last, first) + 1,
    days = Array.from({ length: len > 3660 ? 0 : len }, (_, i) => {
      const date = shift(first, i);
      return { date, ...at(date) };
    });
  const max = Math.max(1, ...days.map((o) => Math.max(o.planned, o.actual))),
    hours = sessions
      .filter((e) => within(e.date))
      .reduce((n, e) => n + e.minutes / 60, 0),
    total = sessions.reduce((n, e) => n + e.minutes / 60, 0),
    finished = goals.filter((g) => stats(g).pct === 100).length;
  const week = Array.from(
      { length: 7 },
      (_, i) => at(shift(day, -i)).actual,
    ).reduce((a, b) => a + b, 0),
    target = id ? goals[0]?.weekly : d.settings.weekly;
  const sumDone = dates.filter(within).length;
  const peak = days.slice().sort((a, b) => b.actual - a.actual)[0];
  let count = 0,
    angle = 0;
  const colors = ["#28865e", "#da963e", "#427cc1", "#986ab3", "#6e9594"];
  const dist = [...goals, { id: "", title: "Other" }]
    .map((g, i) => {
      const h = sessions
          .filter((e) => within(e.date) && e.goal === g.id)
          .reduce((n, e) => n + e.minutes / 60, 0),
        a = angle;
      angle += hours ? (h / hours) * 360 : 0;
      return { ...g, h, arc: colors[i % 5] + " " + a + "deg " + angle + "deg" };
    })
    .filter((o) => o.h);
  return (
    <>
      <div className="metrics">
        {[
          [
            goals.filter((g) => g.status === "Active" && stats(g).pct < 100)
              .length,
            "Active goals",
          ],
          [
            entries.filter((e) => e.kind === "Certificates").length,
            "Credentials",
          ],
          [total.toFixed(1), "Hours studied"],
          [run.current, "Day streak"],
          [completed.length, "Activities done"],
          [Math.round((week / (target || 1)) * 100) + "%", "7-day target"],
        ].map(([v, k]) => (
          <div key={k}>
            <b>{v}</b>
            <small>{k}</small>
          </div>
        ))}
      </div>
      <section>
        <div className="flex">
          <h2 className="grow">
            {compact ? "This week · last 7 days" : "Study patterns"}
          </h2>
          {!compact && (
            <>
              {!goal && <GoalPicker w={w} value={id} set={set} />}
              <Select
                label="Platform"
                value={platform}
                set={provider}
                options={["All platforms", ...d.goals.map((g) => g.provider)]}
              />
              <Select
                label="Days"
                value={period}
                set={choose}
                options={["7", "30", "90", "Year", "All", "Custom"]}
              />
              {period === "Custom" && (
                <>
                  <input
                    aria-label="From"
                    type="date"
                    value={from}
                    onChange={(e) => start(e.target.value || day)}
                  />
                  <input
                    aria-label="To"
                    type="date"
                    value={to}
                    onChange={(e) => end(e.target.value || day)}
                  />
                </>
              )}
            </>
          )}
        </div>
        {!days.length ? (
          <p>Select 1–3660 days.</p>
        ) : (
          <>
            <p>Planned (grey) · Studied (green) · Completed activities</p>
            <div className="bars">
              {days.map((o) => {
                const title =
                  o.date +
                  " · " +
                  o.planned +
                  " planned / " +
                  o.actual.toFixed(1) +
                  " studied min · " +
                  o.count +
                  " done";
                return (
                  <div
                    key={o.date}
                    tabIndex={0}
                    title={title}
                    aria-label={title}
                  >
                    <div>
                      <i style={{ height: (o.planned / max) * 90 }} />
                      <i style={{ height: (o.actual / max) * 90 }} />
                    </div>
                    {o.date.slice(5)}
                    <br />
                    {o.count} done
                  </div>
                );
              })}
            </div>
            {!hours && <p>Save a focus session to see study hours here.</p>}
            {!compact && (
              <>
                <h3>Activity · lighter to darker</h3>
                <div className="heat">
                  {days.map((o) => (
                    <i
                      tabIndex={0}
                      key={o.date}
                      title={
                        o.date +
                        " · " +
                        o.count +
                        " done · " +
                        o.actual.toFixed(1) +
                        " min"
                      }
                      style={{
                        opacity: Math.min(
                          1,
                          0.12 + o.actual / 90 + o.count * 0.25,
                        ),
                      }}
                    />
                  ))}
                </div>
                <p>
                  {hours.toFixed(2)} hours · {(hours / len).toFixed(2)} h/day ·{" "}
                  {new Set(active.filter(within)).size}/{len} days active · Best
                  streak (all time) {run.best}
                </p>
                {peak.actual > 0 && (
                  <p>
                    Most study time on {peak.date} · {peak.actual.toFixed(1)}{" "}
                    minutes
                  </p>
                )}
                <h3>Study minutes by weekday</h3>
                <div className="flex">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                    (label, i) => (
                      <span key={label}>
                        {label}{" "}
                        {days
                          .filter((o) => new Date(o.date).getUTCDay() === i)
                          .reduce((n, o) => n + o.actual, 0)
                          .toFixed(1)}
                      </span>
                    ),
                  )}
                </div>
                <h3>Cumulative completions in range</h3>
                <svg
                  viewBox="0 0 600 90"
                  role="img"
                  aria-label={dates.filter(within).length + " completions"}
                >
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    points={
                      "0,88 " +
                      days
                        .map(
                          (o, i) =>
                            (600 * (i + 1)) / len +
                            "," +
                            (88 -
                              (84 * (count += o.count)) / Math.max(1, sumDone)),
                        )
                        .join(" ")
                    }
                  />
                </svg>
                {hours > 0 && (
                  <div className="flex">
                    <div
                      className="donut"
                      style={{
                        background:
                          "conic-gradient(" +
                          dist.map((o) => o.arc).join(",") +
                          ")",
                      }}
                    />
                    {dist.map((o) => (
                      <span key={o.id}>
                        {o.title} · {o.h.toFixed(2)} h
                      </span>
                    ))}
                  </div>
                )}
                <h3>
                  {finished}/{goals.length} goals completed ·{" "}
                  {Math.round((finished / (goals.length || 1)) * 100)}%
                </h3>
                {goals.map((g) => {
                  let finish = "";
                  try {
                    finish = schedule(g, day).finish || "";
                  } catch {
                    finish = "unavailable";
                  }
                  const s = stats(g),
                    expected = g.target
                      ? Math.max(
                          0,
                          Math.min(
                            100,
                            Math.round(
                              (100 * diff(day, g.start)) /
                                Math.max(1, diff(g.target, g.start)),
                            ),
                          ),
                        )
                      : null;
                  return (
                    <p key={g.id}>
                      {g.title} · {s.pct}%{" "}
                      {expected !== null &&
                        " / " + expected + "% linear target"}{" "}
                      · {g.items.filter((x) => x.review).length} for review
                      {finish && " · Estimated finish " + finish}
                      <progress aria-label={g.title} max="100" value={s.pct} />
                    </p>
                  );
                })}
              </>
            )}
          </>
        )}
      </section>
    </>
  );
}
