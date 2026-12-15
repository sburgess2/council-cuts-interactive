import type { Cut } from "../lib/layout";
import type { CutOption, Impact } from "../data/load";
import { lossColours, lossLevels } from "../lib/theme";

const areas = ["Palmerston North", "Manawatū region, outside Palmerston North", "Somewhere else"];
const maxOthers = 3;

type ResponseFormProps = {
  cuts: Cut[];
  impacts: Impact[];
  options: CutOption[];
};

export const ResponseForm = ({ cuts, impacts, options }: ResponseFormProps) => {
  const impactsFor = (cut: string) =>
    impacts
      .filter((i) => options.some((o) => o.cut === cut && o.impact_id === i.id))
      .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <form className="form" onSubmit={(e) => e.preventDefault()}>
      <p className="closed-note">
        Submissions are now closed. Thank you to everyone who gave feedback.
      </p>
      <h2>Tell me how the proposed cuts would affect you</h2>

      <fieldset className="readonly" disabled>
        <fieldset className="area">
          <legend>Where do you live?</legend>
          {areas.map((a) => (
            <label key={a}>
              <input type="radio" name="area" value={a} />
              {a}
            </label>
          ))}
        </fieldset>

        <p className="hint">
          Click the arrow next to a proposed funding cut to see the options people could choose from.
        </p>

        {lossLevels.filter((loss) => cuts.some((c) => c.loss === loss)).map((loss) => (
          <div key={loss} className="band" style={{ borderColor: lossColours[loss] }}>
            <h3 style={{ color: lossColours[loss] }}>{loss}</h3>
            {cuts
              .filter((c) => c.loss === loss)
              .map((c) => (
                <details key={c.cut} className="cut">
                  <summary>
                    <span className="cut-name">{c.cut}</span>{" "}
                    <span className="cut-status">({c.status})</span>
                  </summary>
                  <div className="impacts">
                    {impactsFor(c.cut).map((i) => (
                      <label key={i.id}>
                        <input type="checkbox" />
                        {i.label}
                      </label>
                    ))}
                  </div>
                  <div className="others">
                    {Array.from({ length: maxOthers }, (_, index) => (
                      <input
                        key={index}
                        type="text"
                        placeholder="Something else? (60 characters max)"
                        aria-label={`Another impact of ${c.cut}`}
                      />
                    ))}
                  </div>
                </details>
              ))}
          </div>
        ))}
      </fieldset>
    </form>
  );
};
