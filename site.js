/* The newest version, its notes, and the download: the installer is kept in
   pieces, so this fetches them, checks the whole and saves it as one file. */
"use strict";

(async () => {
  const $ = (id) => document.getElementById(id);
  const mb = (n) => `${Math.round(n / 1048576)} MB`;
  let release;
  try {
    const answer = await fetch("update.json", { cache: "no-store" });
    if (!answer.ok) throw new Error();
    release = JSON.parse((await answer.json()).release);
  } catch {
    $("about").textContent = "The download isn't available right now. Try again in a minute.";
    $("notes").textContent = "";
    return;
  }

  const file = release.installer;
  const about = `Early beta, version ${release.shown.replace(" Beta", "")}, ${mb(file.size)}`;
  $("about").textContent = about;
  $("newTitle").textContent = `New in ${release.shown}`;
  $("notes").replaceChildren(
    ...(release.notes.length ? release.notes : ["First release"]).map((note) => {
      const li = document.createElement("li");
      li.textContent = note;
      return li;
    })
  );

  const button = $("get");
  button.disabled = false;
  let busy = false;
  button.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    button.disabled = true;
    try {
      const pieces = [];
      let done = 0;
      for (const part of file.parts) {
        const answer = await fetch(part);
        if (!answer.ok || !answer.body) throw new Error();
        const reader = answer.body.getReader();
        for (;;) {
          const { value, done: over } = await reader.read();
          if (over) break;
          pieces.push(value);
          done += value.length;
          $("fill").style.width = `${(done / file.size) * 100}%`;
          $("getText").textContent = `${mb(done)} of ${mb(file.size)}`;
        }
      }
      const whole = new Blob(pieces, { type: "application/vnd.microsoft.portable-executable" });
      const sum = await crypto.subtle.digest("SHA-512", await whole.arrayBuffer());
      const hex = Array.from(new Uint8Array(sum), (b) => b.toString(16).padStart(2, "0")).join("");
      if (whole.size !== file.size || hex !== file.sha512) throw new Error();

      const link = document.createElement("a");
      link.href = URL.createObjectURL(whole);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      $("about").textContent = "Downloaded. Open it from your Downloads folder to install.";
    } catch {
      $("about").textContent = "The download stopped partway. Check your connection and try again.";
    }
    $("fill").style.width = "0";
    $("getText").textContent = "Download for Windows";
    button.disabled = false;
    busy = false;
  });
})();
