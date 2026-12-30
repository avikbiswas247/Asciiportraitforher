"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { W, H, SETS, INKS, prepare, draw } from "../lib/ascii";

const btn = "min-h-12 rounded-full px-6 font-semibold transition active:scale-95 disabled:opacity-40";
const main = `${btn} bg-[#ff7a9c] text-[#2a0d1c]`;
const ghost = `${btn} border border-white/30`;

function Slider({ label, value, set, min, max, step = 0.01 }) {
  return <label className="block text-sm">{label}
    <input type="range" className="h-8" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} />
  </label>;
}
function Chips({ items, value, set }) {
  return <div className="flex flex-wrap gap-2">{items.map((k) =>
    <button key={k} aria-pressed={k === value} onClick={() => set(k)}
      className={`min-h-11 rounded-full border px-4 text-sm ${k === value ? "border-[#ffc46b] bg-[#ffc46b] text-[#2a0d1c]" : "border-white/25"}`}>{k}</button>)}</div>;
}

export default function Page() {
  const [img, setImg] = useState(null);
  const [step, setStep] = useState(1);
  const [crop, setCrop] = useState({ zoom: 1, x: 0.5, y: 0.3 });
  const [o, setO] = useState({ set: "Your words", word: "LOKKHI", ink: "Photo", cols: 100, light: 1.15,
    msg: "Lokkhi, I’m sorry. Your smile is my home.", mouth: [{ x: 0.4, y: 0.66 }, { x: 0.6, y: 0.66 }] });
  const [busy, setBusy] = useState(false);
  const [video, setVideo] = useState(null);
  const [note, setNote] = useState("");
  const cv = useRef(null), start = useRef(0), drag = useRef(null);
  const src = useMemo(() => img && prepare(img, crop), [img, crop]);
  const put = (k) => (v) => { setO((s) => ({ ...s, [k]: v })); setVideo(null); };

  useEffect(() => {
    if (step !== 3 || !src) return;
    const g = cv.current.getContext("2d");
    const still = !busy && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id, last = 0;
    const tick = (now) => {
      if (now - last > 32) { last = now; draw(g, src, o, still ? 6 : Math.max(0, now - start.current) / 1000); }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [step, src, o, busy]);

  async function load(e) {
    const f = e.target.files[0];
    if (!f) return;
    try { setImg(await createImageBitmap(f)); setStep(2); setVideo(null); setNote(""); }
    catch { setNote("That photo could not be opened. Try a JPG or PNG."); }
  }
  function move(e) {
    if (drag.current === null) return;
    const b = e.currentTarget.getBoundingClientRect();
    const p = { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height };
    put("mouth")(o.mouth.map((q, i) => (i === drag.current ? p : q)));
  }
  function down(e) {
    const b = e.currentTarget.getBoundingClientRect();
    const d = o.mouth.map((q) => Math.hypot(q.x * b.width + b.left - e.clientX, q.y * b.height + b.top - e.clientY));
    drag.current = d[0] < d[1] ? 0 : 1;
    e.currentTarget.setPointerCapture(e.pointerId);
    move(e);
  }
  function save(file) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function share(file) {
    if (!navigator.canShare?.({ files: [file] })) { save(file); setNote("Sharing isn’t available in this browser, so the file was saved."); return; }
    try { await navigator.share({ files: [file], text: o.msg }); }
    catch (e) { if (e.name !== "AbortError") setNote("Sharing failed. Use Save, then attach the file."); }
  }
  const picture = () => new Promise((done) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    draw(c.getContext("2d"), src, o, 6.5);
    c.toBlob((b) => done(new File([b], "for-lokkhi.png", { type: "image/png" })));
  });
  function record() {
    const type = window.MediaRecorder && cv.current.captureStream &&
      ["video/mp4;codecs=avc1", "video/mp4", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return setNote("This browser can’t record video. Save the picture instead.");
    setBusy(true); setVideo(null); setNote("Making your video. Keep this screen open for 7 seconds.");
    start.current = performance.now();
    const rec = new MediaRecorder(cv.current.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 });
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      const t = type.split(";")[0];
      setVideo(new File(chunks, `for-lokkhi.${t.split("/")[1]}`, { type: t }));
      setBusy(false); setNote("Your video is ready.");
    };
    rec.start();
    setTimeout(() => rec.stop(), 7200);
  }
  const replay = () => (start.current = performance.now());

  return <main className="mx-auto max-w-5xl px-4 pb-16 pt-8">
    <header className="mb-8 text-center">
      <h1 className="font-serif text-4xl italic leading-tight sm:text-6xl">Lokkhi, this smile is for you</h1>
      <p className="mx-auto mt-3 max-w-md text-white/70">Turn a photo into a face made of letters, watch it smile, and send your sorry with it.</p>
    </header>

    {step === 1 && <div className="mx-auto max-w-sm text-center">
      <div aria-hidden className="mb-6 animate-pulse text-8xl text-[#ff7a9c]">♥</div>
      <label className={`${main} flex cursor-pointer items-center justify-center`}>Choose a photo
        <input type="file" accept="image/*" className="sr-only" onChange={load} /></label>
      <p className="mt-3 text-sm text-white/60">A clear, front-facing face in good light works best. Your photo stays on your phone.</p>
    </div>}

    {step === 2 && src && <div className="mx-auto max-w-sm space-y-4">
      <p>Drag the two dots onto the corners of the mouth.</p>
      <div className="relative touch-none select-none overflow-hidden rounded-2xl" onPointerDown={down} onPointerMove={move}
        onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
        <img src={src.url} alt="Your photo" draggable={false} className="block w-full" />
        {o.mouth.map((p, i) => <span key={i} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
          className="absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#ff7a9c]/60" />)}
      </div>
      {[["Zoom", "zoom", 1, 3], ["Move left or right", "x", 0, 1], ["Move up or down", "y", 0, 1]].map(([l, k, a, b]) =>
        <Slider key={k} label={l} min={a} max={b} value={crop[k]} set={(v) => setCrop({ ...crop, [k]: v })} />)}
      <button className={`${main} w-full`} onClick={() => { replay(); setStep(3); }}>Make her smile</button>
    </div>}

    {step === 3 && <div className="gap-8 lg:grid lg:grid-cols-2 lg:items-start">
      <div className="sticky top-0 z-10 bg-[#1b0f1f]/90 py-2 lg:top-4">
        <canvas ref={cv} width={W} height={H} role="img" aria-label={`Smiling letter portrait. ${o.msg}`}
          className="mx-auto max-h-[52svh] max-w-full rounded-2xl shadow-2xl shadow-[#ff7a9c]/20 lg:max-h-[85svh]" />
      </div>
      <div className="mt-4 space-y-5">
        <fieldset disabled={busy} className="space-y-5">
          <Chips items={Object.keys(SETS)} value={o.set} set={put("set")} />
          {o.set === "Your words" && <label className="block text-sm">Letters that draw the face
            <input value={o.word} maxLength={40} onChange={(e) => put("word")(e.target.value)} className="mt-1 w-full rounded-xl bg-white/10 p-3 text-base" /></label>}
          <Chips items={Object.keys(INKS)} value={o.ink} set={put("ink")} />
          <Slider label="Detail" min={60} max={130} step={2} value={o.cols} set={put("cols")} />
          <Slider label="Brightness" min={0.6} max={2} value={o.light} set={put("light")} />
          <label className="block text-sm">Your message
            <textarea value={o.msg} rows={3} maxLength={110} onChange={(e) => put("msg")(e.target.value)} className="mt-1 w-full rounded-xl bg-white/10 p-3 text-base" /></label>
          <Chips items={["আমাকে ক্ষমা করে দাও, লক্ষ্মী।", "I was wrong, Lokkhi. Forgive me?"]} value={o.msg} set={put("msg")} />
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-2">
          <button className={main} disabled={busy} onClick={record}>{busy ? "Making video…" : "Create video"}</button>
          {video && <><button className={main} onClick={() => share(video)}>Send video</button>
            <button className={ghost} onClick={() => save(video)}>Save video</button></>}
          <button className={ghost} disabled={busy} onClick={async () => share(await picture())}>Send picture</button>
          <button className={ghost} disabled={busy} onClick={async () => save(await picture())}>Save picture</button>
          <button className={ghost} disabled={busy} onClick={replay}>Replay</button>
          <button className={ghost} disabled={busy} onClick={() => setStep(2)}>Adjust photo</button>
        </div>
      </div>
    </div>}
    <p role="status" className="mt-4 text-center text-[#ffc46b]">{note}</p>
  </main>;
}
