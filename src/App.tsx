import { useEffect, useState } from "react";
import { ResponsiveImpactNetwork } from "./components/ImpactNetwork";
import { ResponseForm } from "./components/ResponseForm";
import { count, cuts, impacts, options, people, votes } from "./data/load";
import { steps } from "./data/steps";
import logo from "./assets/GreenhoodLogo2.png";
import { sharedImpacts } from "./lib/layout";
import { lossColours } from "./lib/theme";

const themeMs = 2500;
const eachThemeMs = 1500;
const surveyHash = "#survey";
const openCuts = cuts.filter((c) => !c.saved);

const withBold = (text: string) =>
  text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));

const withLinks = (text: string) => {
  const parts = text.split(/\[(.+?)\]\((.+?)\)/);
  return parts.map((part, i) => {
    if (i % 3 === 2) return null;
    if (i % 3 === 0) return withBold(part);
    return (
      <a key={i} href={parts[i + 1]} target="_blank" rel="noreferrer">
        {part}
      </a>
    );
  });
};

const titleText = (count: number | null) => {
  if (!count) {
    return "How would the council's proposed budget cuts affect you?";
  }
  const people = count === 1 ? "Manawatū local" : "Manawatū locals";
  return `${count.toLocaleString()} ${people} shared how the council's proposed budget cuts would affect them`;
};

function App() {
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const last = steps.length - 1;
  const [part, setPart] = useState(0);
  const [onSurvey, setOnSurvey] = useState(window.location.hash === surveyHash);
  const themes = step.focus?.type === "shared" && !step.closingOnly ? sharedImpacts(cuts, votes, people) : [];

  const themeCount = themes.length;
  const textOnly = themeCount > 0 && part === 0;
  const text = step.text;
  const staged = step.focus?.type === "loss";
  const toured = !!step.tour;
  const tourLength = step.tour?.length ?? 0;
  const intro = (staged || toured) && part === 0;
  const finalPart = staged || toured ? 1 : themeCount + 1;
  const sequenced = staged || toured || themeCount > 0;
  const lastPart = toured ? tourLength + 1 : staged && (step.corners || step.hint) ? 2 : finalPart;
  const chartStep = toured
    ? { ...step, reveal: true, dimmed: intro, tourPart: part }
    : themeCount > 0
      ? { ...step, reveal: part !== 0 }
      : step.closingOnly
        ? { ...step, dimmed: true }
        : staged
        ? { ...step, reveal: true, dimmed: intro, hideLines: part >= 2, hideClick: part >= 2 }
        : step;
  const extra = step.extraMs ?? 0;
  const nextReady = !sequenced || part >= (themeCount > 0 ? themeCount + 1 : 1);
  const delay = toured
    ? part === 0
      ? Math.max(3000, (step.text?.length ?? 0) * 30) + 1000 + extra
      : part === tourLength
        ? 5000
        : 3500
    : staged
    ? part === 0
      ? Math.max(3000, (step.text?.length ?? 0) * 30) + extra
      : part === 1
        ? Math.max(6000, (step.corners?.[0].length ?? step.hint?.length ?? 0) * 70)
        : 5000
    : part >= 1 && part <= themeCount
      ? eachThemeMs
      : themeMs;

  useEffect(() => {
    if (!sequenced || part >= lastPart) return;
    const timer = setTimeout(() => setPart((p) => p + 1), delay);
    return () => clearTimeout(timer);
  }, [index, part, sequenced, lastPart, delay]);

  useEffect(() => {
    const onHash = () => {
      setOnSurvey(window.location.hash === surveyHash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const goTo = (i: number) => {
    setIndex(i);
    setPart(0);
  };

  const content = (
    <>
      {step.heading && (themeCount === 0 || part === 0) && (
        <span className="step-heading" style={{ color: lossColours[step.heading] }}>
          {step.heading}
        </span>
      )}
      {(themeCount === 0 || textOnly) && !step.corners && !step.tour && !step.hint && !step.introOnly && text && withLinks(text)}
    </>
  );

  return (
    <main>
      <header>
        {(onSurvey || index === last) && <h1 className={!onSurvey ? "title-small" : undefined}>{titleText(count)}</h1>}
        {onSurvey && (
          <p className="survey-link">
            <a className="link" href="#">Back to the chart</a>
          </p>
        )}
        <p className="screen-note">This chart is best viewed on a larger screen, such as a tablet, laptop or desktop computer.</p>
      </header>

      {onSurvey ? (
        <ResponseForm cuts={openCuts} impacts={impacts} options={options} />
      ) : (
        <>
      <section className="story">
        <div className="stage">
          <p className="step-note" aria-live={step.above && !intro ? "polite" : undefined}>
            {step.above && !intro && content}
          </p>
          <div className="chart">
            {intro && (
              <p className="step-text" aria-live="polite">
                {step.heading && (
                  <span className="step-heading" style={{ color: lossColours[step.heading] }}>
                    {step.heading}
                  </span>
                )}
                {text && withLinks(text)}
              </p>
            )}
            {!step.above && !intro && (
              <p className="step-text" aria-live="polite">
                {content}
              </p>
            )}
            <ResponsiveImpactNetwork cuts={cuts} votes={votes} people={people} step={chartStep} highlight={themes[part - 1]} />
          </div>
        </div>
        <div className="step-bottom">
          {step.note && <p className="step-footnote">{step.note}</p>}
          {step.source && <p className="step-source">{step.source}</p>}
          <nav className="step-nav" aria-label="Chart steps">
            <div className="step-controls">
              <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0}>
                Back
              </button>
              <span>
                {index + 1} of {steps.length}
              </span>
              {index < last ? (
                <button type="button" onClick={() => goTo(index + 1)} disabled={!nextReady}>
                  Next
                </button>
              ) : (
                <button type="button" onClick={() => goTo(0)}>
                  Go to beginning
                </button>
              )}
            </div>
            <div className="step-links">
              {index < last && (
                <button type="button" className="link" onClick={() => goTo(last)}>
                  Skip to full chart
                </button>
              )}
              {step.showForm && (
                <a className="link" href={surveyHash}>
                  View the form I used
                </a>
              )}
            </div>
          </nav>
        </div>
      </section>

      <footer>
        {index === last && (
          <p>
            This chart does not include everything in the proposal; it has focused on proposed cuts that I think are important to the community (for example, it does not include parking revenue or rubbish bag pricing). This was a small group of people who chose to respond, so it is not a representative survey.
          </p>
        )}
        {index === last && (
          <p className="credit">
            Created by Sara Burgess <img src={logo} alt="Greenhood Data" />
          </p>
        )}
      </footer>
        </>
      )}
    </main>
  );
}

export default App;
