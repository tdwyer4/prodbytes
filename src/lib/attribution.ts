export function getAttribution() {
  let stored: { source?: string; campaign?: string } = {};
  try {
    stored = JSON.parse(localStorage.getItem("pb_attrib") || "{}");
  } catch {}
  return {
    source: stored.source || "direct",
    campaign: stored.campaign || "",
    page: location.pathname,
  };
}