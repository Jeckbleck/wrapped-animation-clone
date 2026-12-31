import { useEffect, useState } from "react";
import {
  ALIGNMENTS, DEFAULTS, hasSmallText, hasTitle, LIGHT, MOST, hasLitPictures, hasOwnOpening, isCovered, PALETTE_NAMES, SHAPE_NAMES, TITLE, TITLE_RANGE, TRANSITION_NAMES,
  type Backdrop, type LightSetting, type Look, type Looks, type Setting, type TitleLook, type TitleSetting,
} from "../backdrop/look.ts";
import type { Slide } from "../content/schema.ts";
import "./editor.css";

const LABELS: Record<Setting, string> = {
  bands: "Bands", warp: "Warp", softness: "Softness", calm: "Calm middle", trail: "Trail", grain: "Grain",
};
/** Light enough to read on a dark backdrop. */
const TEXT_COLOURS = ["#ffffff", "#ffb09a", "#ffd75e", "#def45a", "#8ff0c8", "#8fd8ff", "#c9b8ff", "#ff9fd0"];
const GLOW_COLOURS = ["#ffffff", "#ff6a4d", "#ffb13d", "#b4e234", "#1fc79a", "#2f8bff", "#6a3cff", "#ff4a9c"];
const LIGHT_LABELS: Record<LightSetting, string> = { strength: "Strength", size: "Size", spread: "Spread" };
const TITLE_LABELS: Record<TitleSetting, string> = {
  size: "Size", lines: "Line spacing", letters: "Letter spacing", weight: "Thickness", tilt: "Tilt", x: "Left, right", y: "Up, down", small: "Small text",
};
const capital = (name: string) => name[0].toUpperCase() + name.slice(1);

type Props = { slides: Slide[]; index: number; looks: Looks; saved: Looks; onChange: (looks: Looks) => void; onSaved: (looks: Looks) => void };

/** Chooses each slide's backdrop and transition. Only part of `npm run dev`, never of the show. */
export default function EditMenu({ slides, index, looks, saved, onChange, onSaved }: Props) {
  const slide = slides[index];
  const look = looks[slide.id] ?? {};
  const { backdrop } = look;
  const [message, setMessage] = useState("");
  const [last, setLast] = useState<Backdrop>({ shape: "discs", theme: "ink", ...DEFAULTS });
  const unsaved = JSON.stringify(looks) !== JSON.stringify(saved);

  useEffect(() => {
    if (!unsaved) return;
    setMessage("");
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const update = (part: Partial<Look>) => {
    const { [slide.id]: _, ...others } = looks;
    const next = { ...look, ...part };
    if (!next.backdrop) delete next.backdrop;
    if (!next.transition || next.transition === "plain") delete next.transition;
    if (!next.text) delete next.text;
    if (!next.title || !Object.keys(next.title).length) delete next.title;
    if (!next.light || JSON.stringify(next.light) === JSON.stringify(LIGHT)) delete next.light;
    onChange(Object.keys(next).length ? { ...others, [slide.id]: next } : others);
  };
  const { colour: lightColour, ...lit } = { ...LIGHT, ...look.light };
  const shine = (part: Partial<Record<LightSetting, number>>) => update({ light: { ...lit, ...part, ...(lightColour && { colour: lightColour }) } });
  /** Leaves out whatever is as designed. */
  const typeset = (part: TitleLook) =>
    update({ title: Object.fromEntries(Object.entries({ ...look.title, ...part }).filter(([name, value]) => value !== undefined && value !== false && value !== TITLE[name as TitleSetting])) });
  const titled = slides.slice(0, index).findLastIndex(hasTitle);
  const paint = (part: Partial<Backdrop>) => {
    const next = { ...(backdrop ?? last), ...part };
    setLast(next);
    update({ backdrop: next });
  };

  const before = index > 0 ? looks[slides[index - 1].id]?.backdrop : undefined;
  const same = !!before && JSON.stringify(before) === JSON.stringify(backdrop);

  const save = async () => {
    setMessage("Saving…");
    try {
      const reply = await fetch("/__look", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(looks) });
      if (!reply.ok) throw new Error(await reply.text());
      onSaved(looks);
      setMessage("Saved. Run npm run build before the show.");
    } catch (error) {
      setMessage(`Not saved: ${(error as Error).message}`);
    }
  };

  const covered = isCovered(slide);
  const fixed = index === 0 ? "The show starts here, so nothing leads into it." : hasOwnOpening(slide) ? "This slide has its own opening." : null;
  return (
    <aside className="edit">
      <header>
        <h2>Slide {index + 1} of {slides.length}</h2>
        <p>{slide.id}, {slide.type}</p>
      </header>

      <fieldset>
        <legend>Transition into this slide</legend>
        {fixed ? <p>{fixed}</p> : (
          <div className="edit-row">
            {TRANSITION_NAMES.map((name) => (
              <button key={name} aria-pressed={(look.transition ?? "plain") === name} onClick={() => update({ transition: name })}>{capital(name)}</button>
            ))}
          </div>
        )}
      </fieldset>

      {hasTitle(slide) && (
        <fieldset>
          <legend>Title</legend>
          <div className="edit-row">
            {ALIGNMENTS.map((name) => (
              <button key={name} aria-pressed={(look.title?.align ?? "left") === name} onClick={() => typeset({ align: name === "left" ? undefined : name })}>{capital(name)}</button>
            ))}
            <button aria-pressed={!!look.title?.italic} onClick={() => typeset({ italic: !look.title?.italic })}>Italic</button>
            <button aria-pressed={!!look.title?.caps} onClick={() => typeset({ caps: !look.title?.caps })}>Capitals</button>
          </div>
          {(Object.keys(TITLE) as TitleSetting[]).filter((name) => name !== "small" || hasSmallText(slide)).map((name) => (
            <label key={name}>
              <span>{TITLE_LABELS[name]}</span>
              <input
                type="range" min={TITLE_RANGE[name][0]} max={TITLE_RANGE[name][1]} step={name === "weight" ? 50 : 1} value={look.title?.[name] ?? TITLE[name]}
                onChange={(event) => typeset({ [name]: Number(event.target.value) })}
                onPointerUp={(event) => event.currentTarget.blur()}
              />
              <output>{look.title?.[name] ?? TITLE[name]}</output>
            </label>
          ))}
          <div className="edit-row">
            {titled >= 0 && <button onClick={() => update({ title: looks[slides[titled].id]?.title })}>Same as slide {titled + 1}</button>}
            <button onClick={() => update({ title: undefined })}>Reset title</button>
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend>Text colour</legend>
        <Colours match={covered ? `Match ${slide.type === "video" ? "video" : "picture"}` : "Match background"} colours={TEXT_COLOURS} chosen={look.text} onChange={(text) => update({ text })} />
      </fieldset>

      <fieldset>
        <legend>Backdrop</legend>
        {covered ? <p>A photo or video covers this slide, so a backdrop would not be seen.</p> : (
          <div className="edit-row">
            {before && !isCovered(slides[index - 1]) && <button aria-pressed={same} onClick={() => paint(before)}>Same as slide {index}</button>}
            <button aria-pressed={!backdrop} onClick={() => update({ backdrop: undefined })}>None</button>
            {SHAPE_NAMES.map((name) => (
              <button key={name} aria-pressed={backdrop?.shape === name} onClick={() => paint({ shape: name })}>{capital(name)}</button>
            ))}
          </div>
        )}
      </fieldset>

      {backdrop && !covered && (
        <>
          <fieldset>
            <legend>Theme</legend>
            <div className="edit-row">
              {PALETTE_NAMES.map((name) => (
                <button key={name} aria-pressed={backdrop.theme === name} onClick={() => paint({ theme: name })}>{capital(name)}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Pattern</legend>
            {(Object.keys(DEFAULTS) as Setting[]).map((name) => (
              <label key={name}>
                <span>{LABELS[name]}</span>
                <input
                  type="range" min="0" max={MOST[name]} value={backdrop[name]}
                  onChange={(event) => paint({ [name]: Number(event.target.value) })}
                  // Gives the arrow keys back to the slides after dragging.
                  onPointerUp={(event) => event.currentTarget.blur()}
                />
                <output>{backdrop[name]}</output>
              </label>
            ))}
            <div className="edit-row"><button onClick={() => paint(DEFAULTS)}>Reset pattern</button></div>
          </fieldset>
        </>
      )}

      {hasLitPictures(slide) && (
        <fieldset>
          <legend>Light behind pictures</legend>
          {(Object.keys(LIGHT) as LightSetting[]).map((name) => (
            <label key={name}>
              <span>{LIGHT_LABELS[name]}</span>
              <input
                type="range" min="0" max="100" value={lit[name]}
                onChange={(event) => shine({ [name]: Number(event.target.value) })}
                onPointerUp={(event) => event.currentTarget.blur()}
              />
              <output>{lit[name]}</output>
            </label>
          ))}
          <Colours match="Match background" colours={GLOW_COLOURS} chosen={lightColour} onChange={(colour) => update({ light: { ...lit, ...(colour && { colour }) } })} />
        </fieldset>
      )}

      <footer>
        <button className="edit-save" disabled={!unsaved} onClick={save}>{unsaved ? "Save" : "Nothing to save"}</button>
        <p role="status">{message}</p>
        <p className="edit-help">See a transition again: Left arrow, then Shift + Right arrow. E closes this menu.</p>
      </footer>
    </aside>
  );
}

type ColoursProps = { match: string; colours: string[]; chosen?: string; onChange: (colour?: string) => void };

/** Matching, a few ready colours, or any other one. */
function Colours({ match, colours, chosen, onChange }: ColoursProps) {
  const own = chosen !== undefined && !colours.includes(chosen);
  return (
    <div className="edit-row">
      <button aria-pressed={chosen === undefined} onClick={() => onChange(undefined)}>{match}</button>
      {colours.map((colour) => (
        <button key={colour} className="edit-colour" style={{ background: colour }} aria-label={colour} aria-pressed={chosen === colour} onClick={() => onChange(colour)} />
      ))}
      <span className={own ? "edit-own chosen" : "edit-own"}>
        Other
        <input type="color" aria-label="Another colour" value={chosen ?? colours[0]} onChange={(event) => onChange(event.target.value)} />
      </span>
    </div>
  );
}
