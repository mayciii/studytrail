import { useState, useEffect, useRef } from "react";
import {
  blank,
  localRepository,
  type WorkspaceRepository,
  validate,
  today,
  recordOf,
  stamp,
  type Goal,
  type Data,
  type Entry,
  type Item,
} from "./model";
import { schedule, stats } from "./learning";
export function useWorkspace() {
  const [error, warn] = useState(""),
    blocked = useRef(false),
    repository = useRef<WorkspaceRepository | null>(null);
  const [d, set] = useState(() => {
    try {
      repository.current = localRepository(localStorage);
      return repository.current.read();
    } catch {
      blocked.current = true;
      return blank();
    }
  });
  const [route, nav] = useState(location.hash.slice(1) || "Dashboard"),
    [modal, show] = useState(""),
    [draft, edit] = useState<Goal>(),
    [entry, form] = useState<Entry>(),
    [item, inspect] = useState<Item>(),
    [source, origin] = useState(""),
    [toast, tell] = useState(""),
    [now, tick] = useState(Date.now());
  useEffect(() => {
    const change = () => {
        try {
          nav(decodeURIComponent(location.hash.slice(1)) || "Dashboard");
        } catch {
          nav("Dashboard");
        }
        show("");
        window.scrollTo(0, 0);
      },
      id = setInterval(() => tick(Date.now()), 1000);
    window.addEventListener("hashchange", change);
    change();
    return () => {
      clearInterval(id);
      window.removeEventListener("hashchange", change);
    };
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => tell(""), 2300);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const [page, id, tab = "Overview"] = route.split("/"),
    g = d.goals.find((x) => x.id === id),
    day = today(d.settings.zone, now);
  function go(path: string) {
    show("");
    location.hash = path;
    nav(path);
  }
  function save(p: Partial<Data>, message = "", event?: string, goal = "") {
    const next = { ...d, ...p };
    if (event)
      next.entries = [
        { ...recordOf("Activity", event, goal), date: day },
        ...next.entries,
      ];
    try {
      validate(next);
    } catch {
      alert(
        "Check required fields, dates, durations, hierarchy and HTTP links. Changes were not applied.",
      );
      return false;
    }
    try {
      if (blocked.current || !repository.current) throw Error();
      repository.current.write(next);
      warn("");
      if (message) tell(message);
    } catch {
      blocked.current = true;
      warn(
        "Storage unavailable or changed in another tab. Changes are in memory. Export before reloading.",
      );
    }
    set(next);
    return true;
  }
  function goals(v: Goal) {
    return [
      { ...v, updatedAt: Date.now() },
      ...d.goals.filter((x) => x.id !== v.id),
    ];
  }
  function update(v: Goal, event?: string) {
    return save({ goals: goals(v) }, "", event, v.id);
  }
  function complete(v: Goal, x: Item, done = !x.done) {
    return {
      ...v,
      items: v.items.map((o) =>
        o.id === x.id
          ? {
              ...o,
              updatedAt: Date.now(),
              done,
              skip: false,
              completedAt: done ? day : "",
            }
          : o,
      ),
    };
  }
  function toggle(v: Goal, x: Item) {
    const next = complete(v, x);
    const finished = !x.done && stats(next).pct === 100 && stats(v).pct !== 100;
    const course = v.items.find(
      (o) =>
        o.kind === "Course" &&
        o.id !== x.id &&
        (o.id === x.parent ||
          o.id === v.items.find((a) => a.id === x.parent)?.parent),
    );
    const courseDone =
      course &&
      stats(next, course.id).pct === 100 &&
      stats(v, course.id).pct !== 100;
    update(
      next,
      (x.done ? "Reopened " : "Completed ") +
        x.title +
        (courseDone ? " · Course complete — " + course.title : "") +
        (finished ? " · Learning track completed — " + v.title : ""),
    );
    if (!x.done && stats(next).pct === 100 && stats(v).pct !== 100)
      go("My Goals/" + v.id);
  }
  function wizard(v: Goal, from = "") {
    edit(v);
    origin(from);
    show("wizard");
  }
  function open(v: Goal, x?: Item, editing = false) {
    if (!x) {
      go("My Goals/" + v.id + "/Roadmap");
      return;
    }
    edit(v);
    inspect(x);
    show(editing ? "edit" : "lesson");
    if (!editing && !x.done) update({ ...v, current: x.id });
  }
  function focus(v: Goal, x = stats(v).current) {
    if (!x) return go("My Goals/" + v.id + "/Roadmap");
    if (d.timer && (d.timer.goal !== v.id || d.timer.item !== x.id))
      tell("Finish or discard the current session first");
    if (!d.timer)
      save({
        goals: goals({ ...v, current: x.id }),
        timer: {
          id: stamp().id,
          goal: v.id,
          item: x.id,
          start: 0,
          length: d.settings.focus,
          until: 0,
          elapsed: 0,
          note: "",
          pomodoro: false,
        },
      });
    go("Focus");
  }
  function add(e: Entry) {
    form(e);
    show("entry");
  }
  function regenerate(v: Goal) {
    return [
      ...d.entries.filter(
        (e) =>
          e.goal !== v.id ||
          e.kind !== "Study Planner" ||
          e.done ||
          e.date < day,
      ),
      ...schedule(v, day).plans,
    ];
  }
  return {
    d,
    save,
    g,
    go,
    page,
    tab,
    modal,
    show,
    draft,
    entry,
    item,
    source,
    toast,
    now,
    day,
    update,
    goals,
    complete,
    toggle,
    wizard,
    open,
    focus,
    add,
    regenerate,
    error:
      error ||
      (blocked.current
        ? "Unable to load local data. Original storage protected. Working in memory."
        : ""),
  };
}
export type W = ReturnType<typeof useWorkspace>;
