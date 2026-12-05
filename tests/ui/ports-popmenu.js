// parity: macos windows linux
// window: 760x480
// A container with several published ports lists all of them in a popmenu on
// hover or click of its ports cell, so any port can be opened or copied from
// the container list without opening the detail view (#1204).
const R = [];
const t = (name, fn) => { try { fn(); R.push("PASS " + name); } catch (e) { R.push("FAIL " + name + ": " + e.message); } };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(m + ": got " + JSON.stringify(a) + " want " + JSON.stringify(b)); };

const now = Math.floor(Date.now() / 1000);
ui.vm = "running";
kiri.on({
  type: "lists",
  containers: [
    {
      Id: "one", Names: ["/single-port"], Image: "nginx:alpine", State: "running", Status: "Up 1 hour", Created: now - 60,
      Ports: [{ IP: "0.0.0.0", PublicPort: 8081, PrivatePort: 80, Type: "tcp" }],
      Labels: {},
    },
    {
      Id: "multi", Names: ["/multi-port"], Image: "app:dev", State: "running", Status: "Up 1 hour", Created: now - 30,
      Ports: [
        { IP: "0.0.0.0", PublicPort: 8080, PrivatePort: 80, Type: "tcp" },
        { IP: "::", PublicPort: 8080, PrivatePort: 80, Type: "tcp" },
        { IP: "0.0.0.0", PublicPort: 8443, PrivatePort: 443, Type: "tcp" },
        { IP: "0.0.0.0", PublicPort: 9090, PrivatePort: 9000, Type: "tcp" },
      ],
      Labels: {},
    },
  ],
  images: [], volumes: [], networks: [],
});
show("containers");

const row = (id) => document.querySelector(`tr[data-key="${id}"]`);

t("single-port container renders no popmenu trigger", () => {
  eq(!!row("one").querySelector("[data-portmenu]"), false, "no wrapper");
  eq(!!row("one").querySelector(".port-more"), false, "no +N more");
  eq(row("one").querySelector("a.port").textContent, "8081→80", "first port");
});

t("multi-port container shows first port and +2 more", () => {
  eq(!!row("multi").querySelector('[data-portmenu="multi"]'), true, "wrapper");
  eq(row("multi").querySelector("a.port").textContent, "8080→80", "first port");
  eq(row("multi").querySelector(".port-more").textContent, "+2 more", "+2 more label");
});

t("hovering ports opens popmenu with all deduplicated ports", () => {
  const wrap = row("multi").querySelector('[data-portmenu="multi"]');
  wrap.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
  const pop = $("port-pop");
  eq(!!pop, true, "popmenu exists");
  const labels = [...pop.querySelectorAll(".port-go .p")].map((el) => el.textContent);
  eq(labels, ["8080→80", "8443→443", "9090→9000"], "all ports listed");
});

t("clicking a port in popmenu opens its URL and closes the menu", () => {
  sent.length = 0;
  const btn = [...$("port-pop").querySelectorAll(".port-go")].find((el) => el.dataset.open === "http://localhost:8443");
  btn.click();
  eq(sent.filter((m) => m.cmd === "open").map((m) => m.name), ["http://localhost:8443"], "open sent");
  eq(!!$("port-pop"), false, "menu closed");
});

t("clicking +N more opens popmenu without navigating to detail, and copy copies URL", () => {
  sent.length = 0;
  row("multi").querySelector(".port-more").click();
  eq(ui.detail, null, "stayed on list");
  const pop = $("port-pop");
  eq(!!pop, true, "popmenu opened");
  const copy = [...pop.querySelectorAll(".port-copy")].find((el) => el.dataset.copy === "http://localhost:9090");
  copy.click();
  eq(sent.filter((m) => m.cmd === "copy").map((m) => m.name), ["http://localhost:9090"], "copy sent");
  eq(!!document.querySelector(".copied-tip"), true, "copied tip shown");
  eq(!!$("port-pop"), true, "menu stays open after copy");
});

t("Escape closes popmenu and returns focus to +N more", () => {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  eq(!!$("port-pop"), false, "menu closed");
  eq(document.activeElement, row("multi").querySelector(".port-more"), "focus restored");
});

report(R);
