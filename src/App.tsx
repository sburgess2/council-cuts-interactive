import { useEffect, useState } from "react";
import { ResponsiveImpactNetwork } from "./components/ImpactNetwork";
import { ResponseForm } from "./components/ResponseForm";
import { count, cuts, impacts, options, people, votes } from "./data/load";
import { steps } from "./data/steps";
import logo from "./assets/GreenhoodLogo2.png";
import { sharedImpacts } from "./lib/layout";
import { lossColours } from "./lib/theme";

const themeMs = 2500;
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
  const themes = step.focus?.type === "shared" ? sharedImpacts(cuts, votes, people) : [];

  const themeCount = themes.length;

  useEffect(() => {
    if (themeCount === 0) return;
    const timer = setInterval(() => setPart((p) => (p + 1) % (themeCount + 1)), themeMs);
    return () => clearInterval(timer);
  }, [themeCount]);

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

  return (
    <main>
      <header>
        {(onSurvey || index === 0 || index === last) && <h1>{titleText(count)}</h1>}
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
          <p className={step.above ? "step-note" : "step-text"} aria-live="polite">
            {step.heading && (
              <span className="step-heading" style={{ color: lossColours[step.heading] }}>
                {step.heading}
              </span>
            )}
            {step.text && withLinks(step.text)}
          </p>
          <div className="chart">
            <ResponsiveImpactNetwork cuts={cuts} votes={votes} people={people} step={step} highlight={themes[part - 1]} />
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
                <button type="button" onClick={() => goTo(index + 1)}>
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
