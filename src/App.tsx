import { useEffect, useState } from "react";
import { ResponsiveImpactNetwork } from "./components/ImpactNetwork";
import { ResponseForm } from "./components/ResponseForm";
import { cuts } from "./data/load";
import { steps } from "./data/steps";
import { useLiveData } from "./hooks/use-live-data";
import logo from "./assets/GreenhoodLogo2.png";
import { sharedImpacts } from "./lib/layout";

const themeMs = 2500;
const surveyHash = "#survey";
const openCuts = cuts.filter((c) => !c.saved);

const withLinks = (text: string) => {
  const parts = text.split(/\[(.+?)\]\((.+?)\)/);
  return parts.map((part, i) => {
    if (i % 3 === 2) return null;
    if (i % 3 === 0) return part;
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
  const { votes, people, impacts, options, count, online, refresh } = useLiveData();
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
        <h1>{titleText(count)}</h1>
        {onSurvey && (
          <p className="survey-link">
            <a className="link" href="#">Back to the chart</a>
          </p>
        )}
        <p className="screen-note">This chart is best viewed on a larger screen, such as a tablet, laptop or desktop computer.</p>
      </header>

      {onSurvey ? (
        <ResponseForm cuts={openCuts} impacts={impacts} options={options} online={online} onSubmitted={refresh} />
      ) : (
        <>
      <section className="story">
        <div className="stage">
          <p className={step.above ? "step-note" : "step-text"} aria-live="polite">
            {step.text && withLinks(step.text)}
          </p>
          <div className="chart">
            <ResponsiveImpactNetwork cuts={cuts} votes={votes} people={people} step={step} highlight={themes[part - 1]} />
          </div>
        </div>
        <nav className="step-nav" aria-label="Chart steps">
          <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0}>
            Back
          </button>
          <span>
            {index + 1} of {steps.length}
          </span>
          <button type="button" onClick={() => goTo(index + 1)} disabled={index === last}>
            Next
          </button>
          {index < last && (
            <button type="button" className="link" onClick={() => goTo(last)}>
              Skip to full chart
            </button>
          )}
          <a className="link" href={surveyHash}>
            View survey
          </a>
        </nav>
      </section>

      <footer>
        {index === last && (
          <p className="credit">
            Created by Sara Burgess, <img src={logo} alt="Greenhood Data" />
          </p>
        )}
      </footer>
        </>
      )}
    </main>
  );
}

export default App;
