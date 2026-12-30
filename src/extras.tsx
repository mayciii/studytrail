import type { Workspace } from "./account";
import { day } from "./profile";
export function Insights({ profile }: { profile: Workspace["profile"] }) {
  const count = (i: number) => profile.days[day(i)]?.length || 0;
  let start = count(0) ? 0 : -1,
    streak = 0;
  while (count(start - streak)) streak++;
  const dates = Array.from({ length: 182 }, (_, i) => i - 181);
  return (
    <section className="card">
      <div className="row">
        <h2>{streak} day streak</h2>
        <b>
          {dates.slice(-7).reduce((n, d) => n + count(d), 0)} completions this
          week (7 days)
        </b>
      </div>
      <p>Last 26 weeks · Course steps, practice and weekly check-ins</p>
      <div className="heat">
        {dates.map((i) => (
          <span
            key={i}
            title={day(i) + " · " + count(i)}
            style={{
              background: [
                "#dde6df",
                "#93cea4",
                "#47a371",
                "#17764c",
                "#09492f",
              ][Math.min(4, count(i))],
            }}
          />
        ))}
      </div>
      <small>
        {day(-181)} — {day()} · Darker green means more activity. Historical
        backups without dates start with an empty calendar.
      </small>
    </section>
  );
}
export function Certificates({ profile, update }: Workspace) {
  return (
    <>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            v = (k: string) => String(f.get(k)).trim();
          if (!v("name") || !v("issuer")) return;
          update({
            ...profile,
            certs: [
              {
                name: v("name"),
                issuer: v("issuer"),
                date: v("date"),
                url: v("url"),
              },
              ...profile.certs,
            ],
          });
          e.currentTarget.reset();
        }}
      >
        <h2>Record a credential</h2>
        <input required name="name" placeholder="Certification name" />
        <input required name="issuer" placeholder="Issuing organization" />
        <label>
          Earned on
          <input required name="date" type="date" max={day()} />
        </label>
        <input
          name="url"
          type="url"
          pattern="https?://.+"
          placeholder="Verification link (optional)"
        />
        <button className="green">Add certificate</button>
      </form>
      {profile.certs.map((c, i) => (
        <div className="card row" key={i}>
          <b>
            {c.name}
            <small>
              {c.issuer} · {c.date}
            </small>
          </b>
          {c.url && (
            <a target="_blank" rel="noopener" href={c.url}>
              Verify ↗
            </a>
          )}
          <button
            onClick={() => {
              if (confirm("Remove this certificate?"))
                update({
                  ...profile,
                  certs: profile.certs.filter((_, j) => i !== j),
                });
            }}
          >
            Remove
          </button>
        </div>
      ))}
    </>
  );
}
