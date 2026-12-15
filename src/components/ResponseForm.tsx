import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import type { Cut } from "../lib/layout";
import type { CutOption, Impact } from "../hooks/use-live-data";
import { lossColours, lossLevels } from "../lib/theme";

const areas = ["Palmerston North", "Manawatū region, outside Palmerston North", "Somewhere else"];
const storageKey = "council-cuts-submitted";
const maxOthers = 3;
const blockMs = 2 * 60 * 60 * 1000;

const shuffleKey = (id: number, seed: number) => Math.imul(id ^ seed, 2654435761) >>> 0;

const submittedRecently = () => Date.parse(localStorage.getItem(storageKey) ?? "") > Date.now() - blockMs;

type Answer = { impacts: number[]; others: string[] };

type ResponseFormProps = {
  cuts: Cut[];
  impacts: Impact[];
  options: CutOption[];
  online: boolean | null;
  onSubmitted: () => void;
};

const emptyAnswer: Answer = { impacts: [], others: [""] };

export const ResponseForm = ({ cuts, impacts, options, online, onSubmitted }: ResponseFormProps) => {
  const [area, setArea] = useState("");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "already" | "error">(() =>
    submittedRecently() ? "already" : "idle",
  );
  const [message, setMessage] = useState("");
  const [shuffleSeed] = useState(() => Math.floor(Math.random() * 2 ** 31));

  const impactsFor = (cut: string) =>
    impacts
      .filter((i) => options.some((o) => o.cut === cut && o.impact_id === i.id))
      .sort((a, b) => shuffleKey(a.id, shuffleSeed) - shuffleKey(b.id, shuffleSeed));

  const answerFor = (cut: string) => answers[cut] ?? emptyAnswer;
  const update = (cut: string, next: Answer) => setAnswers((prev) => ({ ...prev, [cut]: next }));

  const toggleImpact = (cut: string, id: number) => {
    const a = answerFor(cut);
    update(cut, {
      ...a,
      impacts: a.impacts.includes(id) ? a.impacts.filter((x) => x !== id) : [...a.impacts, id],
    });
  };

  const setOther = (cut: string, index: number, value: string) => {
    const a = answerFor(cut);
    update(cut, { ...a, others: a.others.map((o, i) => (i === index ? value : o)) });
  };

  const addOther = (cut: string) => {
    const a = answerFor(cut);
    if (a.others.length < maxOthers) update(cut, { ...a, others: [...a.others, ""] });
  };

  const filled = Object.entries(answers)
    .map(([cut, a]) => ({
      cut,
      impacts: a.impacts,
      others: a.others.map((o) => o.trim()).filter(Boolean),
    }))
    .filter((a) => a.impacts.length > 0 || a.others.length > 0);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !area || filled.length === 0) return;

    setStatus("sending");
    const { error } = await supabase.rpc("submit_answers", { p_area: area, p_answers: filled });

    if (error) {
      setStatus("error");
      setMessage(
        error.message.includes("Already submitted")
          ? "A response has already been sent from this internet connection in the last 2 hours. Thank you for taking part."
          : "Sorry, something went wrong sending your answers. Please try again.",
      );
      return;
    }

    localStorage.setItem(storageKey, new Date().toISOString());
    setStatus("sent");
    onSubmitted();
  };

  if (status === "sent" || status === "already") {
    return (
      <section className="form">
        <h2>Thank you</h2>
        <p>
          {status === "sent"
            ? "Your answers have been added to the chart. New suggestions will appear once they've been checked."
            : "You've already shared your answers from this browser. Thank you for taking part."}
        </p>
      </section>
    );
  }

  if (online === null) return null;

  if (!online) {
    return (
      <section className="form">
        <h2>Responses are closed for now</h2>
        <p>The chart shows the answers received so far.</p>
      </section>
    );
  }

  return (
    <form className="form" onSubmit={submit}>
      <p className="closed-note">
        Submissions are now closed. Thank you to everyone who gave feedback.
      </p>
      <h2>Tell me how the proposed cuts would affect you</h2>

      <fieldset className="area">
        <legend>Where do you live?</legend>
        {areas.map((a) => (
          <label key={a}>
            <input
              type="radio"
              name="area"
              value={a}
              checked={area === a}
              onChange={() => setArea(a)}
              required
            />
            {a}
          </label>
        ))}
      </fieldset>

      <p className="hint">
        Click the arrow next to a proposed funding cut to open it. Open any proposed funding cuts
        that would affect you, your family and friends, or your environment, then tick how each
        one would affect you. You can answer as many proposed funding cuts as you like.
      </p>

      {lossLevels.filter((loss) => cuts.some((c) => c.loss === loss)).map((loss) => (
        <div key={loss} className="band" style={{ borderColor: lossColours[loss] }}>
          <h3 style={{ color: lossColours[loss] }}>{loss}</h3>
          {cuts
            .filter((c) => c.loss === loss)
            .map((c) => {
              const a = answerFor(c.cut);
              const chosen = a.impacts.length + a.others.filter((o) => o.trim()).length;
              return (
                <details key={c.cut} className="cut">
                  <summary>
                    <span className="cut-name">{c.cut}</span>{" "}
                    <span className="cut-status">({c.status})</span>
                    {chosen > 0 && <span className="chosen">{chosen} chosen</span>}
                  </summary>
                  <div className="impacts">
                    {impactsFor(c.cut).map((i) => (
                      <label key={i.id}>
                        <input
                          type="checkbox"
                          checked={a.impacts.includes(i.id)}
                          onChange={() => toggleImpact(c.cut, i.id)}
                        />
                        {i.label}
                      </label>
                    ))}
                  </div>
                  <div className="others">
                    {a.others.map((o, index) => (
                      <input
                        key={index}
                        type="text"
                        maxLength={60}
                        placeholder="Something else? (60 characters max)"
                        aria-label={`Another impact of ${c.cut}`}
                        value={o}
                        onChange={(e) => setOther(c.cut, index, e.target.value)}
                      />
                    ))}
                    {a.others.length < maxOthers && (
                      <button type="button" className="link" onClick={() => addOther(c.cut)}>
                        + Add another
                      </button>
                    )}
                  </div>
                </details>
              );
            })}
        </div>
      ))}

      {status === "error" && <p className="error">{message}</p>}

      <button
        type="submit"
        className="submit"
        disabled={!area || filled.length === 0 || status === "sending"}
      >
        {status === "sending" ? "Sending…" : "Send my answers"}
      </button>
      <p className="hint">You can only send your answers once, so check them before sending.</p>
    </form>
  );
};
