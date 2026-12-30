import { createRoot } from "react-dom/client";
if (
  new URLSearchParams(location.search).has("account") ||
  location.hash.includes("access_token=") ||
  new URLSearchParams(location.search).has("code")
) {
  void import("./main");
} else {
  void import("./Studio").then(({ Studio }) =>
    createRoot(document.getElementById("root")!).render(<Studio />),
  );
}
