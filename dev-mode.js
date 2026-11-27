// Developer mode: ?dev=1 turns it on and saves that on this device; ?dev=0 turns it off.
// A classic script loaded in <head>, so the "dev" class is set before the page draws and developer content never flashes.

/** True if developer mode should be on, given the URL query and the saved value ("1", "0" or null). */
function devModeOn(search, saved){
  const p = new URLSearchParams(search).get("dev");
  return p === "1" ? true : p === "0" ? false : saved === "1";
}

if (typeof document !== "undefined") {
  let on = devModeOn(location.search, null);
  try { // storage can be blocked (Safari with website data blocked); the URL still works then
    on = devModeOn(location.search, localStorage.getItem("rc_dev"));
    localStorage.setItem("rc_dev", on ? "1" : "0");
  } catch {}
  document.documentElement.classList.toggle("dev", on);
}
globalThis.devModeOn = devModeOn;
